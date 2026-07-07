<?php

namespace Tests\Feature;

use App\Models\DiscoverSignal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdmirersTest extends TestCase
{
    use RefreshDatabase;

    public function test_someone_who_liked_you_appears_in_likes(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create(['first_name' => 'Bob']);

        DiscoverSignal::create([
            'actor_id' => $bob->id,
            'target_id' => $alice->id,
            'action' => 'curious',
        ]);

        Sanctum::actingAs($alice);
        $this->getJson('/api/v1/discover/likes')
            ->assertOk()
            ->assertJsonPath('meta.count', 1)
            ->assertJsonPath('data.0.id', $bob->id);
    }

    public function test_a_not_now_signal_does_not_count_as_a_like(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        DiscoverSignal::create([
            'actor_id' => $bob->id,
            'target_id' => $alice->id,
            'action' => 'not_now',
        ]);

        Sanctum::actingAs($alice);
        $this->getJson('/api/v1/discover/likes')
            ->assertOk()
            ->assertJsonPath('meta.count', 0);
    }

    public function test_admirer_you_already_passed_on_is_excluded(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        DiscoverSignal::create(['actor_id' => $bob->id, 'target_id' => $alice->id, 'action' => 'curious']);
        DiscoverSignal::create(['actor_id' => $alice->id, 'target_id' => $bob->id, 'action' => 'not_now']);

        Sanctum::actingAs($alice);
        $this->getJson('/api/v1/discover/likes')
            ->assertOk()
            ->assertJsonPath('meta.count', 0);
    }

    public function test_liking_back_creates_a_match_and_removes_from_likes(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        DiscoverSignal::create(['actor_id' => $bob->id, 'target_id' => $alice->id, 'action' => 'curious']);

        Sanctum::actingAs($alice);

        // Alice sees Bob as an admirer.
        $this->getJson('/api/v1/discover/likes')->assertJsonPath('meta.count', 1);

        // Liking back turns it into a match.
        $this->postJson("/api/v1/discover/{$bob->id}/action", ['action' => 'curious'])
            ->assertOk()
            ->assertJsonPath('match.matched', true);

        // Bob is no longer an admirer, and shows as a fresh (unmessaged) match.
        $this->getJson('/api/v1/discover/likes')->assertJsonPath('meta.count', 0);
        $this->getJson('/api/v1/matches')
            ->assertOk()
            ->assertJsonPath('data.0.other_user.id', $bob->id)
            ->assertJsonPath('data.0.has_messages', false);
    }
}
