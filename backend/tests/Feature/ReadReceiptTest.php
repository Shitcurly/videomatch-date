<?php

namespace Tests\Feature;

use App\Events\MessagesRead;
use App\Models\Message;
use App\Models\User;
use App\Services\MatchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReadReceiptTest extends TestCase
{
    use RefreshDatabase;

    public function test_marking_read_updates_messages_and_broadcasts(): void
    {
        Event::fake([MessagesRead::class]);

        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversation = $match->conversation;

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $alice->id,
            'body' => 'Hello Bob',
            'type' => 'text',
        ]);

        Sanctum::actingAs($bob);
        $this->postJson("/api/v1/conversations/{$conversation->id}/read")->assertOk();

        $this->assertNotNull($message->fresh()->read_at);
        Event::assertDispatched(MessagesRead::class, fn ($e) => $e->conversationId === $conversation->id
            && $e->readerId === $bob->id);
    }

    public function test_marking_read_is_noop_when_nothing_unread(): void
    {
        Event::fake([MessagesRead::class]);

        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);

        // Bob has no unread messages from Alice.
        Sanctum::actingAs($bob);
        $this->postJson("/api/v1/conversations/{$match->conversation->id}/read")->assertOk();

        Event::assertNotDispatched(MessagesRead::class);
    }

    public function test_user_cannot_mark_read_on_foreign_conversation(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $carol = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);

        Sanctum::actingAs($carol);
        $this->postJson("/api/v1/conversations/{$match->conversation->id}/read")
            ->assertNotFound();
    }
}
