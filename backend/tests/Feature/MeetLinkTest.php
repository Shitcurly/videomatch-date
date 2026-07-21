<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\MatchService;
use App\Services\SafetyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MeetLinkTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['daily.api_key' => 'daily-test-key']);
        Http::fake([
            'api.daily.co/v1/rooms/*' => Http::response([], 200),
            'api.daily.co/v1/rooms' => Http::response([
                'name' => 'videomatch-chat-test',
                'url' => 'https://videomatch.daily.co/videomatch-chat-test',
            ], 200),
            'api.daily.co/v1/meeting-tokens' => Http::response([
                'token' => 'participant-token',
            ], 200),
        ]);
    }

    public function test_video_call_requires_mutual_match_conversation(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        Sanctum::actingAs($alice);

        $this->postJson('/api/v1/conversations/999/meet-links')->assertNotFound();
    }

    public function test_user_can_create_private_daily_call_in_matched_conversation(): void
    {
        $alice = User::factory()->create(['first_name' => 'Alice']);
        $bob = User::factory()->create();

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($alice);

        $response = $this->postJson("/api/v1/conversations/{$conversationId}/meet-links", [
            'expires_in_minutes' => 60,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.provider', 'daily')
            ->assertJsonPath('data.meeting_code', null)
            ->assertJsonPath('data.url', 'https://videomatch.daily.co/videomatch-chat-test')
            ->assertJsonPath('chat_message.type', 'meet_link');

        $this->assertDatabaseHas('meet_links', [
            'conversation_id' => $conversationId,
            'created_by_user_id' => $alice->id,
            'provider' => 'daily',
            'room_name' => 'videomatch-chat-test',
        ]);

        Http::assertSent(fn (Request $request) => $request->url() === 'https://api.daily.co/v1/rooms'
            && $request['privacy'] === 'private'
            && $request['properties']['max_participants'] === 2);
    }

    public function test_participants_receive_room_bound_join_tokens(): void
    {
        $alice = User::factory()->create(['first_name' => 'Alice']);
        $bob = User::factory()->create(['first_name' => 'Bob']);
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($alice);
        $call = $this->postJson("/api/v1/conversations/{$conversationId}/meet-links")
            ->assertCreated()
            ->json('data');

        Sanctum::actingAs($bob);
        $this->postJson("/api/v1/conversations/{$conversationId}/meet-links/{$call['id']}/join")
            ->assertOk()
            ->assertJsonPath('data.provider', 'daily')
            ->assertJsonPath('data.room_url', 'https://videomatch.daily.co/videomatch-chat-test')
            ->assertJsonPath('data.token', 'participant-token');

        Http::assertSent(fn (Request $request) => $request->url() === 'https://api.daily.co/v1/meeting-tokens'
            && $request['properties']['room_name'] === 'videomatch-chat-test'
            && $request['properties']['user_id'] === substr(
                hash_hmac('sha256', (string) $bob->id, (string) config('app.key')),
                0,
                32,
            )
            && $request['properties']['eject_at_token_exp'] === true);
    }

    public function test_non_participant_cannot_create_or_join_call(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $stranger = User::factory()->create();

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($stranger);

        $this->postJson("/api/v1/conversations/{$conversationId}/meet-links")
            ->assertNotFound();
        $this->postJson("/api/v1/conversations/{$conversationId}/meet-links/999/join")
            ->assertNotFound();
    }

    public function test_blocked_matches_cannot_create_video_calls(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        app(SafetyService::class)->block($bob, $alice->id);

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$match->conversation->id}/meet-links")
            ->assertForbidden();

        Http::assertNotSent(fn (Request $request) => $request->url() === 'https://api.daily.co/v1/rooms');
    }
}
