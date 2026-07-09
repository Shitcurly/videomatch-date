<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PhotoGalleryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    private function withCompletedProfile(User $user): User
    {
        $user->profile()->create(['completion_percent' => 80]);

        return $user->fresh();
    }

    public function test_first_uploaded_photo_becomes_primary_and_sets_avatar(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $res = $this->postJson('/api/v1/profile/photos', [
            'photo' => UploadedFile::fake()->image('me.jpg'),
        ])->assertStatus(201);

        $this->assertCount(1, $res->json('data'));
        $this->assertTrue($res->json('data.0.is_primary'));

        // The primary photo is mirrored into avatar_path for legacy consumers.
        $profile = $user->fresh()->profile;
        $this->assertNotNull($profile->avatar_path);
        $this->assertSame($res->json('data.0.review_status'), 'pending');
    }

    public function test_cannot_exceed_max_photos(): void
    {
        $user = User::factory()->create();
        for ($i = 0; $i < 6; $i++) {
            $user->photos()->create(['path' => "photos/{$user->id}/{$i}.jpg", 'position' => $i]);
        }
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/profile/photos', [
            'photo' => UploadedFile::fake()->image('extra.jpg'),
        ])->assertStatus(422);
    }

    public function test_setting_a_new_primary_updates_the_avatar(): void
    {
        $user = User::factory()->create();
        $first = $user->photos()->create(['path' => 'photos/a.jpg', 'position' => 0, 'is_primary' => true]);
        $second = $user->photos()->create(['path' => 'photos/b.jpg', 'position' => 1]);
        Sanctum::actingAs($user);

        $this->patchJson("/api/v1/profile/photos/{$second->id}/primary")->assertOk();

        $this->assertTrue($second->fresh()->is_primary);
        $this->assertFalse($first->fresh()->is_primary);
        $this->assertDatabaseHas('user_profiles', [
            'user_id' => $user->id,
            'avatar_path' => 'photos/b.jpg',
        ]);
    }

    public function test_deleting_the_primary_promotes_the_next_photo(): void
    {
        $user = User::factory()->create();
        $first = $user->photos()->create(['path' => 'photos/a.jpg', 'position' => 0, 'is_primary' => true]);
        $second = $user->photos()->create(['path' => 'photos/b.jpg', 'position' => 1]);
        Sanctum::actingAs($user);

        $this->deleteJson("/api/v1/profile/photos/{$first->id}")->assertOk();

        $this->assertDatabaseMissing('user_photos', ['id' => $first->id]);
        $this->assertTrue($second->fresh()->is_primary);
        $this->assertDatabaseHas('user_profiles', [
            'user_id' => $user->id,
            'avatar_path' => 'photos/b.jpg',
            // Canonical reference is repointed atomically, not just the cache.
            'main_photo_id' => $second->id,
        ]);
    }

    public function test_setting_primary_repoints_the_main_photo_reference(): void
    {
        $user = User::factory()->create();
        $first = $user->photos()->create(['path' => 'photos/a.jpg', 'position' => 0, 'is_primary' => true]);
        $second = $user->photos()->create(['path' => 'photos/b.jpg', 'position' => 1]);
        Sanctum::actingAs($user);

        $this->patchJson("/api/v1/profile/photos/{$second->id}/primary")->assertOk();

        $this->assertDatabaseHas('user_profiles', [
            'user_id' => $user->id,
            'main_photo_id' => $second->id,
        ]);
    }

    public function test_deleting_the_last_photo_clears_the_avatar_reference(): void
    {
        $user = User::factory()->create();
        $only = $user->photos()->create(['path' => 'photos/a.jpg', 'position' => 0, 'is_primary' => true]);
        Sanctum::actingAs($user);

        $this->deleteJson("/api/v1/profile/photos/{$only->id}")->assertOk();

        $this->assertDatabaseHas('user_profiles', [
            'user_id' => $user->id,
            'avatar_path' => null,
            'main_photo_id' => null,
        ]);
    }

    public function test_visible_gallery_photos_are_shown_to_others(): void
    {
        $viewer = User::factory()->create();
        $candidate = $this->withCompletedProfile(User::factory()->create());
        $candidate->photos()->create(['path' => 'photos/1.jpg', 'position' => 0, 'is_primary' => true, 'review_status' => 'approved']);
        $candidate->photos()->create(['path' => 'photos/2.jpg', 'position' => 1, 'review_status' => 'approved']);
        $candidate->photos()->create(['path' => 'photos/3.jpg', 'position' => 2, 'review_status' => 'rejected']);

        Sanctum::actingAs($viewer);
        $data = $this->getJson('/api/v1/discover/today')->assertOk()->json('data');

        $entry = collect($data)->firstWhere('id', $candidate->id);
        $this->assertNotNull($entry);
        // Approved shown, rejected hidden.
        $this->assertCount(2, $entry['photos']);
    }
}
