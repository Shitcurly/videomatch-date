<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\InAppNotificationService;
use App\Services\MatchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_match_creates_persisted_notifications_for_both_users(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        app(MatchService::class)->createMatch($alice->id, $bob->id);

        $this->assertDatabaseCount('notifications', 2);
        $this->assertSame(1, $alice->fresh()->unreadNotifications()->count());
        $this->assertSame(1, $bob->fresh()->unreadNotifications()->count());
    }

    public function test_user_can_list_and_mark_notifications_read(): void
    {
        $user = User::factory()->create();
        $service = app(InAppNotificationService::class);

        $service->send($user, 'message', 'New message', 'Hello there', '/messages/1', [
            'conversation_id' => 1,
        ]);

        Sanctum::actingAs($user);

        $this->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 1)
            ->assertJsonPath('data.0.type', 'message')
            ->assertJsonPath('data.0.title', 'New message');

        $notificationId = $user->fresh()->notifications()->first()->id;

        $this->patchJson("/api/v1/notifications/{$notificationId}/read")
            ->assertOk()
            ->assertJsonPath('unread_count', 0);

        $this->patchJson('/api/v1/notifications/read-all')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);
    }

    public function test_user_can_delete_a_notification(): void
    {
        $user = User::factory()->create();
        $service = app(InAppNotificationService::class);
        $service->send($user, 'message', 'First', 'Body one', null, []);
        $service->send($user, 'match', 'Second', 'Body two', null, []);

        Sanctum::actingAs($user);

        $target = $user->fresh()->notifications()->latest()->first();

        $this->deleteJson("/api/v1/notifications/{$target->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Notification deleted.');

        $this->assertDatabaseMissing('notifications', ['id' => $target->id]);
        $this->assertSame(1, $user->fresh()->notifications()->count());
    }

    public function test_user_cannot_delete_another_users_notification(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        app(InAppNotificationService::class)->send($owner, 'message', 'Private', 'Body', null, []);

        $notification = $owner->fresh()->notifications()->first();

        Sanctum::actingAs($intruder);

        $this->deleteJson("/api/v1/notifications/{$notification->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('notifications', ['id' => $notification->id]);
    }

    public function test_user_can_clear_all_notifications(): void
    {
        $user = User::factory()->create();
        $service = app(InAppNotificationService::class);
        $service->send($user, 'message', 'One', 'Body', null, []);
        $service->send($user, 'match', 'Two', 'Body', null, []);

        Sanctum::actingAs($user);

        $this->deleteJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);

        $this->assertSame(0, $user->fresh()->notifications()->count());
    }
}
