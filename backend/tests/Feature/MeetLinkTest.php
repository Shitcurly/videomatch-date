<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\MatchModel;
use App\Models\User;
use App\Services\MatchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MeetLinkTest extends TestCase
{
    use RefreshDatabase;

    public function test_meet_link_requires_mutual_match_conversation(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        Sanctum::actingAs($alice);

        $this->postJson('/api/v1/conversations/999/meet-links', [
            'meeting_code' => 'abc-defg-hij',
        ])->assertNotFound();
    }

    public function test_user_can_share_meet_link_in_matched_conversation(): void
    {
        $alice = User::factory()->create(['first_name' => 'Alice']);
        $bob = User::factory()->create();

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($alice);

        $response = $this->postJson("/api/v1/conversations/{$conversationId}/meet-links", [
            'meeting_code' => 'abc-defg-hij',
            'expires_in_minutes' => 60,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.meeting_code', 'abc-defg-hij')
            ->assertJsonPath('data.url', 'https://meet.google.com/abc-defg-hij')
            ->assertJsonPath('chat_message.type', 'meet_link');

        $this->assertDatabaseHas('meet_links', [
            'conversation_id' => $conversationId,
            'created_by_user_id' => $alice->id,
            'meeting_code' => 'abc-defg-hij',
        ]);
    }

    public function test_non_participant_cannot_share_meet_link(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $stranger = User::factory()->create();

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($stranger);

        $this->postJson("/api/v1/conversations/{$conversationId}/meet-links", [
            'meeting_code' => 'abc-defg-hij',
        ])->assertNotFound();
    }

    public function test_invalid_meet_url_is_rejected(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$match->conversation->id}/meet-links", [
            'url' => 'https://evil.example/phish',
        ])->assertStatus(422);
    }
}
