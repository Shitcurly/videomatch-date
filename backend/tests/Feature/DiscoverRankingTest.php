<?php

namespace Tests\Feature;

use App\Models\DiscoverSignal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DiscoverRankingTest extends TestCase
{
    use RefreshDatabase;

    private function userWithProfile(array $profileAttrs = []): User
    {
        $user = User::factory()->create();
        $user->profile()->create(array_merge(['completion_percent' => 80], $profileAttrs));

        return $user->fresh();
    }

    /** @return int[] */
    private function discoverIds(): array
    {
        return array_map(
            fn ($p) => $p['id'],
            $this->getJson('/api/v1/discover/today')->assertOk()->json('data'),
        );
    }

    public function test_someone_who_liked_you_is_ranked_first(): void
    {
        $viewer = $this->userWithProfile();

        // More plain candidates than the daily limit, so selection actually matters.
        for ($i = 0; $i < 9; $i++) {
            $this->userWithProfile();
        }

        $admirer = $this->userWithProfile();
        DiscoverSignal::create([
            'actor_id' => $admirer->id,
            'target_id' => $viewer->id,
            'action' => 'curious',
        ]);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/v1/discover/today')
            ->assertOk()
            ->assertJsonPath('data.0.id', $admirer->id);
    }

    public function test_richer_and_more_aligned_profiles_outrank_sparse_ones(): void
    {
        $viewer = $this->userWithProfile([
            'personality' => ['looking_for' => 'long-term'],
        ]);
        $viewer->update(['country_code' => 'US', 'ethnicity_slug' => 'asian']);

        // Sparse-ish candidate: just clears the 40% discovery gate.
        $sparse = $this->userWithProfile(['completion_percent' => 40]);

        // Highly aligned candidate: same country, ethnicity, intent, complete profile.
        $aligned = $this->userWithProfile([
            'completion_percent' => 100,
            'personality' => ['looking_for' => 'long-term'],
        ]);
        $aligned->update(['country_code' => 'US', 'ethnicity_slug' => 'asian']);

        Sanctum::actingAs($viewer);
        $ids = $this->discoverIds();

        $this->assertLessThan(
            array_search($sparse->id, $ids, true),
            array_search($aligned->id, $ids, true),
            'The more compatible profile should rank ahead of the sparse one.',
        );
    }
}
