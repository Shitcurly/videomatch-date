<?php

namespace Tests\Feature;

use App\Models\IntroReel;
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

    public function test_pending_avatar_is_hidden_from_others(): void
    {
        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('pending');

        Sanctum::actingAs($viewer);

        $this->getJson('/api/v1/discover/today')
            ->assertOk()
            ->assertJsonPath('data.0.id', $candidate->id)
            ->assertJsonPath('data.0.avatar_url', null);
    }

    public function test_approved_avatar_is_shown_to_others(): void
    {
        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('approved');

        Sanctum::actingAs($viewer);

        $response = $this->getJson('/api/v1/discover/today')->assertOk();

        $this->assertNotNull($response->json('data.0.avatar_url'));
    }

    public function test_legacy_config_cannot_expose_pending_avatar(): void
    {
        config(['videomatch.media_premoderation' => false]);

        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('pending');

        Sanctum::actingAs($viewer);

        $this->getJson('/api/v1/discover/today')
            ->assertOk()
            ->assertJsonPath('data.0.id', $candidate->id)
            ->assertJsonPath('data.0.avatar_url', null);
    }

    public function test_owner_always_sees_their_own_pending_avatar(): void
    {
        $owner = $this->candidateWithAvatar('pending');

        Sanctum::actingAs($owner);

        $response = $this->getJson('/api/v1/profile')->assertOk();

        $this->assertNotNull($response->json('data.profile.avatar_url'));
    }

    public function test_pending_intro_reel_is_hidden_from_others_but_visible_to_owner(): void
    {
        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('approved');
        IntroReel::create([
            'user_id' => $candidate->id,
            'source' => 'upload',
            'file_path' => 'intro-reels/'.$candidate->id.'/intro.mp4',
            'status' => 'ready',
            'moderation_status' => 'pending',
        ]);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/v1/discover/today')
            ->assertOk()
            ->assertJsonPath('data.0.id', $candidate->id)
            ->assertJsonPath('data.0.intro_reel', null);

        Sanctum::actingAs($candidate);

        $ownerResponse = $this->getJson('/api/v1/intro-reel')->assertOk();

        $this->assertNotNull($ownerResponse->json('data.video_url'));
    }

    public function test_rejected_avatar_is_hidden(): void
    {
        $viewer = User::factory()->create();
        $candidate = $this->candidateWithAvatar('rejected');

        Sanctum::actingAs($viewer);

        $this->getJson('/api/v1/discover/today')
            ->assertOk()
            ->assertJsonPath('data.0.avatar_url', null);
    }
}
