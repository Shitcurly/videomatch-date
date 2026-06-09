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
}
