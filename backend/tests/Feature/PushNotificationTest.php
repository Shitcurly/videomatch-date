<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\InAppNotificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\SendQueuedNotifications;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PushNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_subscribe_to_push(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/push/subscribe', [
            'endpoint' => 'https://push.example.com/abc',
            'keys' => ['p256dh' => 'public-key', 'auth' => 'auth-secret'],
        ])->assertCreated();

        $this->assertDatabaseHas('push_subscriptions', [
            'endpoint' => 'https://push.example.com/abc',
        ]);
        $this->assertTrue($user->pushSubscriptions()->exists());
    }

    public function test_user_can_unsubscribe_from_push(): void
    {
        $user = User::factory()->create();
        $user->updatePushSubscription('https://push.example.com/abc', 'public-key', 'auth-secret');
        Sanctum::actingAs($user);

        $this->deleteJson('/api/v1/push/subscribe', [
            'endpoint' => 'https://push.example.com/abc',
        ])->assertOk();

        $this->assertFalse($user->fresh()->pushSubscriptions()->exists());
    }

    public function test_notification_queues_web_push_for_subscribed_user(): void
    {
        Queue::fake();

        $user = User::factory()->create();
        $user->updatePushSubscription('https://push.example.com/abc', 'public-key', 'auth-secret');

        app(InAppNotificationService::class)->send($user, 'message', 'Hi', 'A new message');

        // In-app (database) notification persists synchronously.
        $this->assertSame(1, $user->notifications()->count());
        // Browser push is dispatched to the queue.
        Queue::assertPushed(SendQueuedNotifications::class);
    }

    public function test_notification_does_not_queue_push_without_subscription(): void
    {
        Queue::fake();

        $user = User::factory()->create();

        app(InAppNotificationService::class)->send($user, 'message', 'Hi', 'A new message');

        $this->assertSame(1, $user->notifications()->count());
        Queue::assertNotPushed(SendQueuedNotifications::class);
    }
}
