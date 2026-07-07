<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MediaModerationTest extends TestCase
{
    use RefreshDatabase;

    private function candidateWithAvatar(string $reviewStatus): User
    {
        $user = User::factory()->create(['first_name' => 'Candidate']);

        UserProfile::create([
            'user_id' => $user->id,
            'avatar_path' => 'avatars/'.$user->id.'/photo.jpg',
            'avatar_review_status' => $reviewStatus,
            'completion_percent' => 60,
        ]);

        return $user;
    }

    public function test_pending_avatar_is_hidden_from_others_when_premoderation_on(): void
    {
        config(['videomatch.media_premoderation' => true]);

        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('pending');

        Sanctum::actingAs($viewer);

        $this->getJson('/api/v1/discover/today')
            ->assertOk()
            ->assertJsonPath('data.0.id', $candidate->id)
            ->assertJsonPath('data.0.avatar_url', null);
    }

    public function test_approved_avatar_is_shown_to_others_when_premoderation_on(): void
    {
        config(['videomatch.media_premoderation' => true]);

        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('approved');

        Sanctum::actingAs($viewer);

        $response = $this->getJson('/api/v1/discover/today')->assertOk();

        $this->assertNotNull($response->json('data.0.avatar_url'));
    }

    public function test_pending_avatar_is_visible_by_default(): void
    {
        // Default posture (no pre-moderation): media shows on upload.
        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('pending');

        Sanctum::actingAs($viewer);

        $response = $this->getJson('/api/v1/discover/today')->assertOk();

        $this->assertNotNull($response->json('data.0.avatar_url'));
    }

    public function test_owner_always_sees_their_own_pending_avatar(): void
    {
        config(['videomatch.media_premoderation' => true]);

        $owner = $this->candidateWithAvatar('pending');

        Sanctum::actingAs($owner);

        $response = $this->getJson('/api/v1/profile')->assertOk();

        $this->assertNotNull($response->json('data.profile.avatar_url'));
    }

    public function test_rejected_avatar_is_hidden_even_without_premoderation(): void
    {
        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('rejected');

        Sanctum::actingAs($viewer);

        $this->getJson('/api/v1/discover/today')
            ->assertOk()
            ->assertJsonPath('data.0.avatar_url', null);
    }
}
