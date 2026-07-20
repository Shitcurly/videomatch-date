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

    public function test_reaction_notifies_message_author_but_not_self_reactions(): void
    {
        $alice = User::factory()->create(['first_name' => 'Alice']);
        $bob = User::factory()->create(['first_name' => 'Bob']);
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
        ])->assertOk();

        $this->assertDatabaseHas('notifications', [
            'notifiable_id' => $bob->id,
        ]);

        $notification = $bob->fresh()->notifications()->first();
        $this->assertSame('reaction', data_get($notification->data, 'type'));
        $this->assertStringContainsString('Alice reacted ❤️', data_get($notification->data, 'body'));

        // Removing a reaction does not send another notification.
        $this->postJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}/react", [
            'emoji' => '❤️',
        ])->assertOk();

        $this->assertSame(1, $bob->fresh()->notifications()->count());

        // Reacting to your own message stays silent.
        Sanctum::actingAs($bob);
        $this->postJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}/react", [
            'emoji' => '👍',
        ])->assertOk();

        $this->assertSame(1, $bob->fresh()->notifications()->count());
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

    public function test_user_can_react_to_own_message(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $alice->id,
            'body' => 'Deployment completed',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}/react", [
            'emoji' => '🎉',
        ])->assertOk()
            ->assertJsonPath('data.reactions.0.emoji', '🎉')
            ->assertJsonPath('data.reactions.0.reacted', true);
    }

    public function test_cannot_reply_to_own_message(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);

        $original = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $alice->id,
            'body' => 'My own message',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'body' => 'Trying to reply to myself',
            'reply_to_message_id' => $original->id,
        ])->assertCreated()
            ->assertJsonPath('data.reply_to', null);

        $this->assertDatabaseHas('messages', [
            'body' => 'Trying to reply to myself',
            'reply_to_message_id' => null,
        ]);
    }

    public function test_send_is_idempotent_with_client_message_id(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);
        $clientId = '550e8400-e29b-41d4-a716-446655440000';

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'body' => 'Hello once',
            'client_message_id' => $clientId,
        ])->assertCreated();

        $this->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'body' => 'Hello once',
            'client_message_id' => $clientId,
        ])->assertOk();

        $this->assertEquals(1, Message::query()
            ->where('conversation_id', $conversation->id)
            ->where('client_message_id', $clientId)
            ->count());
    }

    public function test_user_can_edit_own_message_within_window(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $alice->id,
            'body' => 'Original text',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->patchJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}", [
            'body' => 'Updated text',
        ])->assertOk()
            ->assertJsonPath('data.body', 'Updated text')
            ->assertJsonPath('data.edited_at', fn ($v) => $v !== null);
    }

    public function test_user_cannot_edit_others_message(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $bob->id,
            'body' => 'Bob said this',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->patchJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}", [
            'body' => 'Hijacked',
        ])->assertForbidden();
    }

    public function test_user_can_delete_own_message(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = $this->conversationFor($alice, $bob);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $alice->id,
            'body' => 'Remove me',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->deleteJson("/api/v1/conversations/{$conversation->id}/messages/{$message->id}")
            ->assertOk()
            ->assertJsonPath('data.body', '')
            ->assertJsonPath('data.deleted_at', fn ($v) => $v !== null);

        $this->assertNotNull($message->fresh()->deleted_at);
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
