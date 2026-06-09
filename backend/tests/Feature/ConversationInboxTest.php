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

    public function test_conversation_detail_includes_match_context(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create(['first_name' => 'Bob']);

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id, 'salon');
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($alice);

        $this->getJson("/api/v1/conversations/{$conversationId}")
            ->assertOk()
            ->assertJsonPath('data.match_source', 'salon')
            ->assertJsonPath('data.other_user.first_name', 'Bob')
            ->assertJsonPath('data.conversation_health.label', 'Your turn to reply');
    }
}
