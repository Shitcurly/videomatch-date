<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\User;
use App\Models\UserPhoto;
use App\Models\UserProfile;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminMediaReviewTest extends TestCase
{
    use RefreshDatabase;

    private AdminUser $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
        $this->admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
    }

    private function adminToken(): string
    {
        return $this->admin->createToken('test')->plainTextToken;
    }

    /**
     * Build a user with a primary (avatar-mirrored) photo plus extra gallery
     * photos, all pending review.
     *
     * @return array{user: User, primary: UserPhoto, extra: UserPhoto}
     */
    private function userWithGallery(): array
    {
        $user = User::factory()->create();

        $primary = UserPhoto::create([
            'user_id' => $user->id,
            'path' => 'photos/'.$user->id.'/primary.jpg',
            'position' => 1,
            'is_primary' => true,
            'review_status' => 'pending',
        ]);

        $extra = UserPhoto::create([
            'user_id' => $user->id,
            'path' => 'photos/'.$user->id.'/extra.jpg',
            'position' => 2,
            'is_primary' => false,
            'review_status' => 'pending',
        ]);

        UserProfile::create([
            'user_id' => $user->id,
            'avatar_path' => $primary->path,
            'avatar_review_status' => 'pending',
            'main_photo_id' => $primary->id,
            'completion_percent' => 40,
        ]);

        return ['user' => $user, 'primary' => $primary, 'extra' => $extra];
    }

    public function test_non_primary_gallery_photos_appear_in_the_review_queue(): void
    {
        ['extra' => $extra] = $this->userWithGallery();

        $this->withToken($this->adminToken())
            ->getJson('/api/v1/admin/moderation/media?status=pending')
            ->assertOk()
            ->assertJsonCount(1, 'data.avatars')
            ->assertJsonCount(1, 'data.photos')
            ->assertJsonPath('data.photos.0.id', $extra->id)
            ->assertJsonPath('data.photos.0.type', 'photo');
    }

    public function test_approving_a_gallery_photo_marks_it_approved(): void
    {
        ['extra' => $extra] = $this->userWithGallery();

        $this->withToken($this->adminToken())
            ->postJson("/api/v1/admin/moderation/media/photo/{$extra->id}", [
                'decision' => 'approved',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');

        $this->assertSame('approved', $extra->fresh()->review_status);
    }

    public function test_approving_avatar_also_approves_the_primary_gallery_photo(): void
    {
        // Core bug: approving the avatar left the gallery showing "In review"
        // because the underlying primary photo row stayed pending.
        ['user' => $user, 'primary' => $primary] = $this->userWithGallery();

        $this->withToken($this->adminToken())
            ->postJson("/api/v1/admin/moderation/media/avatar/{$user->id}", [
                'decision' => 'approved',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');

        $this->assertSame('approved', $primary->fresh()->review_status);
        $this->assertSame('approved', $user->profile->fresh()->avatar_review_status);
    }

    public function test_rejecting_avatar_promotes_next_photo_and_resyncs(): void
    {
        // Edge case: moderator rejects the main photo. The primary is removed and
        // the next gallery photo is promoted to primary/avatar atomically.
        ['user' => $user, 'primary' => $primary, 'extra' => $extra] = $this->userWithGallery();

        $this->withToken($this->adminToken())
            ->postJson("/api/v1/admin/moderation/media/avatar/{$user->id}", [
                'decision' => 'rejected',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected');

        $this->assertDatabaseMissing('user_photos', ['id' => $primary->id]);
        $this->assertTrue($extra->fresh()->is_primary);

        $profile = $user->profile->fresh();
        $this->assertSame($extra->path, $profile->avatar_path);
        $this->assertSame($extra->id, $profile->main_photo_id);
    }

    public function test_review_history_records_recent_decisions(): void
    {
        ['extra' => $extra] = $this->userWithGallery();
        $token = $this->adminToken();

        $this->withToken($token)
            ->postJson("/api/v1/admin/moderation/media/photo/{$extra->id}", [
                'decision' => 'approved',
            ])
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/v1/admin/moderation/media?status=pending')
            ->assertOk()
            ->assertJsonPath('data.history.0.media_type', 'photo')
            ->assertJsonPath('data.history.0.media_id', $extra->id)
            ->assertJsonPath('data.history.0.decision', 'approved');
    }

    public function test_second_decision_on_same_photo_returns_conflict(): void
    {
        ['extra' => $extra] = $this->userWithGallery();
        $token = $this->adminToken();

        $this->withToken($token)
            ->postJson("/api/v1/admin/moderation/media/photo/{$extra->id}", [
                'decision' => 'approved',
            ])
            ->assertOk();

        // Simulates a second moderator acting on an item that is no longer pending.
        $this->withToken($token)
            ->postJson("/api/v1/admin/moderation/media/photo/{$extra->id}", [
                'decision' => 'rejected',
            ])
            ->assertStatus(409);

        // The first (approved) decision must stand.
        $this->assertSame('approved', $extra->fresh()->review_status);
    }
}
