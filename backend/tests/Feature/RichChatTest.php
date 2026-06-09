<?php

namespace Tests\Feature;

use App\Models\Message;
use App\Models\User;
use App\Services\MatchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RichChatTest extends TestCase
{
    use RefreshDatabase;

    private function conversationFor(User $a, User $b)
    {
        return app(MatchService::class)->createMatch($a->id, $b->id)->conversation;
    }

    public function test_user_can_react_and_unreact_to_a_message(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $bob->id,
            'body' => 'Hey',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}/react", [
            'emoji' => '❤️',
        ])->assertOk()
            ->assertJsonPath('data.reactions.0.emoji', '❤️')
            ->assertJsonPath('data.reactions.0.count', 1)
            ->assertJsonPath('data.reactions.0.reacted', true);

        $this->assertDatabaseHas('message_reactions', [
            'message_id' => $message->id,
            'user_id' => $alice->id,
            'emoji' => '❤️',
        ]);

        // Toggling the same emoji removes it.
        $this->postJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}/react", [
            'emoji' => '❤️',
        ])->assertOk()
            ->assertJsonCount(0, 'data.reactions');

        $this->assertDatabaseMissing('message_reactions', [
            'message_id' => $message->id,
            'user_id' => $alice->id,
        ]);
    }

    public function test_user_can_reply_to_a_message(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);

        $original = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $bob->id,
            'body' => 'Original message',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'body' => 'My reply',
            'reply_to_message_id' => $original->id,
        ])->assertCreated()
            ->assertJsonPath('data.reply_to.id', $original->id)
            ->assertJsonPath('data.reply_to.preview', 'Original message');

        $this->assertDatabaseHas('messages', [
            'body' => 'My reply',
            'reply_to_message_id' => $original->id,
        ]);
    }

    public function test_reply_to_foreign_message_is_ignored(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $carol = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);
        $other = $this->conversationFor($alice, $carol);

        $foreign = Message::create([
            'conversation_id' => $other->id,
            'user_id' => $carol->id,
            'body' => 'Foreign',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'body' => 'Reply attempt',
            'reply_to_message_id' => $foreign->id,
        ])->assertCreated()
            ->assertJsonPath('data.reply_to', null);
    }

    public function test_user_cannot_react_in_foreign_conversation(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $carol = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $alice->id,
            'body' => 'Hi',
            'type' => 'text',
        ]);

        Sanctum::actingAs($carol);
        $this->postJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}/react", [
            'emoji' => '👍',
        ])->assertNotFound();
    }
}
