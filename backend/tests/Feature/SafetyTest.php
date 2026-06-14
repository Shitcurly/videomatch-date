<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\MatchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SafetyTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_block_another_user(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        Sanctum::actingAs($alice);

        $this->postJson('/api/v1/safety/block', ['user_id' => $bob->id])
            ->assertOk();

        $this->assertDatabaseHas('user_blocks', [
            'blocker_id' => $alice->id,
            'blocked_id' => $bob->id,
        ]);
    }

    public function test_blocking_prevents_messaging_in_existing_conversation(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        $match = app(MatchService::class)->createMatch($alice->id, $bob->id);
        $conversationId = $match->conversation->id;

        Sanctum::actingAs($alice);
        $this->postJson('/api/v1/safety/block', ['user_id' => $bob->id])->assertOk();

        // Alice (blocker) cannot message Bob.
        $this->postJson("/api/v1/conversations/{$conversationId}/messages", [
            'body' => 'Hello?',
        ])->assertStatus(403);

        // Bob (blocked) also cannot message Alice.
        Sanctum::actingAs($bob);
        $this->postJson("/api/v1/conversations/{$conversationId}/messages", [
            'body' => 'Why no reply?',
        ])->assertStatus(403);
    }

    public function test_reporting_a_user_also_blocks_them(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        Sanctum::actingAs($alice);

        $this->postJson('/api/v1/safety/report', [
            'user_id' => $bob->id,
            'reason' => 'harassment',
            'details' => 'Inappropriate messages',
        ])->assertCreated();

        $this->assertDatabaseHas('safety_reports', [
            'reporter_id' => $alice->id,
            'reported_id' => $bob->id,
            'reason' => 'harassment',
            'status' => 'open',
        ]);

        $this->assertDatabaseHas('user_blocks', [
            'blocker_id' => $alice->id,
            'blocked_id' => $bob->id,
        ]);
    }

    public function test_blocked_user_is_hidden_from_discovery(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $bob->profile()->create(['completion_percent' => 80]);

        Sanctum::actingAs($alice);
        $alice->profile()->create(['completion_percent' => 80]);

        $this->postJson('/api/v1/safety/block', ['user_id' => $bob->id])->assertOk();

        $response = $this->getJson('/api/v1/discover/today')->assertOk();
        $ids = collect($response->json('data'))->pluck('id');

        $this->assertFalse($ids->contains($bob->id));
    }

    public function test_user_cannot_block_self(): void
    {
        $alice = User::factory()->create();
        Sanctum::actingAs($alice);

        $this->postJson('/api/v1/safety/block', ['user_id' => $alice->id])
            ->assertStatus(422);
    }

    public function test_user_can_unblock_someone_they_blocked(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        Sanctum::actingAs($alice);
        $this->postJson('/api/v1/safety/block', ['user_id' => $bob->id])->assertOk();

        $this->deleteJson("/api/v1/safety/block/{$bob->id}")
            ->assertOk()
            ->assertJsonPath('message', 'User unblocked.');

        $this->assertDatabaseMissing('user_blocks', [
            'blocker_id' => $alice->id,
            'blocked_id' => $bob->id,
        ]);
    }

    public function test_block_status_reflects_who_blocked_whom(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        Sanctum::actingAs($alice);
        $this->postJson('/api/v1/safety/block', ['user_id' => $bob->id])->assertOk();

        $this->getJson("/api/v1/safety/block/{$bob->id}/status")
            ->assertOk()
            ->assertJsonPath('blocked_by_me', true)
            ->assertJsonPath('has_blocked_me', false);

        Sanctum::actingAs($bob);
        $this->getJson("/api/v1/safety/block/{$alice->id}/status")
            ->assertOk()
            ->assertJsonPath('blocked_by_me', false)
            ->assertJsonPath('has_blocked_me', true);
    }

    public function test_blocked_users_list_only_includes_users_i_blocked(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $carol = User::factory()->create();

        Sanctum::actingAs($alice);
        $this->postJson('/api/v1/safety/block', ['user_id' => $bob->id])->assertOk();

        Sanctum::actingAs($carol);
        $this->postJson('/api/v1/safety/block', ['user_id' => $alice->id])->assertOk();

        Sanctum::actingAs($alice);
        $this->getJson('/api/v1/safety/blocks')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.user_id', $bob->id);
    }
}
