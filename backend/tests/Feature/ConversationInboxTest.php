<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use App\Services\MatchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ConversationInboxTest extends TestCase
{
    use RefreshDatabase;

    public function test_inbox_sorts_unread_and_your_turn_first(): void
    {
        $alice = User::factory()->create(['first_name' => 'Alice']);
        $bob = User::factory()->create(['first_name' => 'Bob']);
        $cara = User::factory()->create(['first_name' => 'Cara']);

        $matchBob = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $matchCara = app(MatchService::class)->createMatch($alice->id, $cara->id);

        $conversationBob = $matchBob->conversation;
        $conversationCara = $matchCara->conversation;

        Message::create([
            'conversation_id' => $conversationBob->id,
            'user_id' => $bob->id,
            'body' => 'Hey Alice',
            'type' => 'text',
        ]);
        $conversationBob->update(['last_message_at' => now()]);

        Message::create([
            'conversation_id' => $conversationCara->id,
            'user_id' => $alice->id,
            'body' => 'Hi Cara',
            'type' => 'text',
        ]);
        $conversationCara->update(['last_message_at' => now()->subMinute()]);

        Sanctum::actingAs($alice);

        $response = $this->getJson('/api/v1/conversations')->assertOk();

        $this->assertSame($conversationBob->id, $response->json('data.0.id'));
        $this->assertTrue($response->json('data.0.your_turn'));
        $this->assertSame(1, $response->json('data.0.unread_count'));
    }

    public function test_inbox_search_by_name_and_message_body(): void
    {
        $alice = User::factory()->create(['first_name' => 'Alice']);
        $bob = User::factory()->create(['first_name' => 'Bob']);
        $cara = User::factory()->create(['first_name' => 'Cara']);

        $matchBob = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $matchCara = app(MatchService::class)->createMatch($alice->id, $cara->id);

        Message::create([
            'conversation_id' => $matchBob->conversation->id,
            'user_id' => $bob->id,
            'body' => 'Hello from the mountains',
            'type' => 'text',
        ]);

        Message::create([
            'conversation_id' => $matchCara->conversation->id,
            'user_id' => $cara->id,
            'body' => 'Generic hello',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->getJson('/api/v1/conversations?q=Bob')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.other_user.first_name', 'Bob');

        $this->getJson('/api/v1/conversations?q=mountains')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.other_user.first_name', 'Bob');
    }

    public function test_inbox_renders_rich_text_preview_without_html_tags(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);

        Message::create([
            'conversation_id' => $match->conversation->id,
            'user_id' => $alice->id,
            'body' => '<p><strong>hi</strong> there</p>',
            'type' => 'rich_text',
        ]);
        $match->conversation->update(['last_message_at' => now()]);

        Sanctum::actingAs($alice);

        $this->getJson('/api/v1/conversations')
            ->assertOk()
            ->assertJsonPath('data.0.last_message.body', 'hi there');
    }

    public function test_messages_paginate_with_before_id(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversation = $match->conversation;

        for ($i = 1; $i <= 5; $i++) {
            Message::create([
                'conversation_id' => $conversation->id,
                'user_id' => $i % 2 === 0 ? $bob->id : $alice->id,
                'body' => "Message {$i}",
                'type' => 'text',
            ]);
        }

        Sanctum::actingAs($alice);

        $initial = $this->getJson("/api/v1/conversations/{$conversation->id}/messages?limit=3")
            ->assertOk()
            ->assertJsonPath('meta.has_more', true);

        $this->assertCount(3, $initial->json('data'));
        $this->assertSame('Message 3', $initial->json('data.0.body'));
        $this->assertSame('Message 5', $initial->json('data.2.body'));

        $oldestId = $initial->json('data.0.id');

        $older = $this->getJson("/api/v1/conversations/{$conversation->id}/messages?before_id={$oldestId}&limit=3")
            ->assertOk()
            ->assertJsonPath('meta.has_more', false);

        $this->assertCount(2, $older->json('data'));
        $this->assertSame('Message 1', $older->json('data.0.body'));
        $this->assertSame('Message 2', $older->json('data.1.body'));
    }

    public function test_user_can_pin_and_unpin_conversation(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$conversationId}/pin")
            ->assertOk()
            ->assertJsonPath('is_pinned', true);

        $this->getJson('/api/v1/conversations')
            ->assertOk()
            ->assertJsonPath('data.0.is_pinned', true);

        $this->deleteJson("/api/v1/conversations/{$conversationId}/pin")
            ->assertOk()
            ->assertJsonPath('is_pinned', false);
    }

    public function test_suggestions_return_contextual_replies(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create(['first_name' => 'Bob']);

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversation = $match->conversation;

        Message::create([
            'conversation_id' => $conversation->id,
            'user_id' => $bob->id,
            'body' => 'I love hiking on weekends',
            'type' => 'text',
        ]);

        Sanctum::actingAs($alice);

        $this->getJson("/api/v1/conversations/{$conversation->id}/suggestions")
            ->assertOk()
            ->assertJsonCount(3, 'data');
    }

    public function test_conversation_detail_includes_match_context(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create(['first_name' => 'Bob']);

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id, 'themed_event');
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($alice);

        $this->getJson("/api/v1/conversations/{$conversationId}")
            ->assertOk()
            ->assertJsonPath('data.match_source', 'themed_event')
            ->assertJsonPath('data.other_user.first_name', 'Bob')
            ->assertJsonPath('data.viewer.id', $alice->id)
            ->assertJsonPath('data.viewer.first_name', $alice->first_name)
            ->assertJsonPath('data.conversation_health.label', 'Your turn to reply');
    }
}
