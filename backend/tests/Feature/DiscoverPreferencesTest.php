<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DiscoverPreferencesTest extends TestCase
{
    use RefreshDatabase;

    private function userWithProfile(array $userAttrs, array $profileAttrs = []): User
    {
        $user = User::factory()->create($userAttrs);
        $user->profile()->create(array_merge([
            'completion_percent' => 80,
        ], $profileAttrs));

        return $user->fresh();
    }

    /** @return int[] */
    private function discoverIds(): array
    {
        $response = $this->getJson('/api/v1/discover/today')->assertOk();

        return array_map(fn ($p) => $p['id'], $response->json('data'));
    }

    public function test_forward_gender_preference_hides_unwanted_genders(): void
    {
        $viewer = $this->userWithProfile([], ['gender' => 'female', 'seeking_genders' => ['male']]);
        $man = $this->userWithProfile([], ['gender' => 'male']);
        $woman = $this->userWithProfile([], ['gender' => 'female']);

        Sanctum::actingAs($viewer);
        $ids = $this->discoverIds();

        $this->assertContains($man->id, $ids);
        $this->assertNotContains($woman->id, $ids);
    }

    public function test_candidate_who_does_not_want_viewer_gender_is_excluded(): void
    {
        // Viewer is open to everyone, but the candidate only wants to meet men.
        $viewer = $this->userWithProfile([], ['gender' => 'female', 'seeking_genders' => []]);
        $picky = $this->userWithProfile([], ['gender' => 'male', 'seeking_genders' => ['male']]);

        Sanctum::actingAs($viewer);

        $this->assertNotContains($picky->id, $this->discoverIds());
    }

    public function test_forward_age_range_filters_candidates(): void
    {
        $viewer = $this->userWithProfile([], [
            'birth_date' => now()->subYears(30),
            'pref_age_min' => 25,
            'pref_age_max' => 32,
        ]);
        $inRange = $this->userWithProfile([], ['birth_date' => now()->subYears(27)]);
        $tooOld = $this->userWithProfile([], ['birth_date' => now()->subYears(45)]);

        Sanctum::actingAs($viewer);
        $ids = $this->discoverIds();

        $this->assertContains($inRange->id, $ids);
        $this->assertNotContains($tooOld->id, $ids);
    }

    public function test_candidate_age_preference_excludes_out_of_range_viewer(): void
    {
        $viewer = $this->userWithProfile([], ['birth_date' => now()->subYears(42)]);
        $wantsYounger = $this->userWithProfile([], [
            'birth_date' => now()->subYears(28),
            'pref_age_min' => 25,
            'pref_age_max' => 32,
        ]);

        Sanctum::actingAs($viewer);

        $this->assertNotContains($wantsYounger->id, $this->discoverIds());
    }

    public function test_no_preferences_stays_open_to_everyone(): void
    {
        $viewer = $this->userWithProfile([], ['gender' => 'male']);
        $a = $this->userWithProfile([], ['gender' => 'female']);
        $b = $this->userWithProfile([], ['gender' => 'male']);

        Sanctum::actingAs($viewer);
        $ids = $this->discoverIds();

        $this->assertContains($a->id, $ids);
        $this->assertContains($b->id, $ids);
    }

    public function test_age_is_exposed_on_discover_payload(): void
    {
        $viewer = $this->userWithProfile([]);
        $this->userWithProfile([], ['birth_date' => now()->subYears(33)]);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/v1/discover/today')
            ->assertOk()
            ->assertJsonPath('data.0.age', 33);
    }

    public function test_preferences_can_be_saved_and_validated(): void
    {
        $viewer = $this->userWithProfile([]);
        Sanctum::actingAs($viewer);

        $this->patchJson('/api/v1/profile', [
            'gender' => 'female',
            'seeking_genders' => ['male', 'non-binary'],
            'pref_age_min' => 26,
            'pref_age_max' => 40,
        ])
            ->assertOk()
            ->assertJsonPath('data.profile.seeking_genders', ['male', 'non-binary'])
            ->assertJsonPath('data.profile.pref_age_min', 26);

        // max < min is rejected.
        $this->patchJson('/api/v1/profile', [
            'pref_age_min' => 40,
            'pref_age_max' => 30,
        ])->assertStatus(422);

        // Under-18 birth date is rejected.
        $this->patchJson('/api/v1/profile', [
            'birth_date' => now()->subYears(16)->format('Y-m-d'),
        ])->assertStatus(422);
    }
}
