<?php

namespace App\Services;

use App\Events\MainPhotoChanged;
use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Single source of truth for a user's photos and avatar.
 *
 * The avatar IS the user's primary gallery photo. `user_profiles.avatar_path`
 * and `avatar_review_status` are a denormalized mirror of that primary
 * `user_photos` row, kept in lock-step so the nav avatar, the discover/themed event
 * representative image, and the gallery "Main" star can never diverge.
 *
 * Every mutation runs inside a transaction so we never leave a half-applied
 * state (e.g. avatar updated but the photo row not, or two primaries).
 */
class PhotoService
{
    public function __construct(private ProfileCompletionService $completion) {}

    /**
     * Recompute the primary photo and mirror it onto the profile avatar.
     * Guarantees exactly one primary photo and a consistent avatar reference.
     */
    public function syncPrimaryAvatar(User $user): UserProfile
    {
        return DB::transaction(function () use ($user) {
            $photos = $user->photos()->orderBy('position')->get();

            $primary = $photos->firstWhere('is_primary', true) ?? $photos->first();

            // Enforce a single primary flag across the gallery.
            foreach ($photos as $photo) {
                $shouldBePrimary = $primary !== null && $photo->id === $primary->id;
                if ((bool) $photo->is_primary !== $shouldBePrimary) {
                    $photo->update(['is_primary' => $shouldBePrimary]);
                }
            }

            $profile = $user->profile()->firstOrCreate(['user_id' => $user->id]);
            $previousMainId = $profile->main_photo_id;

            $profile->update([
                // Canonical reference; avatar_path/status below are a derived cache.
                'main_photo_id' => $primary?->id,
                'avatar_path' => $primary?->path,
                // When there is no photo the status is irrelevant (avatar_path is
                // null and the review queue filters those out); default to a
                // neutral 'approved' so an empty avatar never sits in the queue.
                'avatar_review_status' => $primary?->review_status ?? 'approved',
            ]);

            $this->completion->sync($profile->fresh(), $user->introReel);

            // Deferred until after commit via ShouldDispatchAfterCommit, so a
            // rolled-back transaction never emits a phantom change.
            if ($previousMainId !== $primary?->id) {
                event(new MainPhotoChanged($user, $primary));
            }

            return $profile->fresh();
        });
    }

    /**
     * Approve the avatar: approve the underlying primary photo AND mirror the
     * approved status onto the profile so the gallery badge and the public
     * avatar update together.
     */
    public function approveAvatar(User $user): UserProfile
    {
        return DB::transaction(function () use ($user) {
            $primary = $this->currentPrimary($user);
            $primary?->update(['review_status' => 'approved']);

            return $this->syncPrimaryAvatar($user);
        });
    }

    /**
     * Reject the avatar: delete the offending primary photo and promote the next
     * gallery photo (if any) to primary/avatar, all atomically.
     */
    public function rejectAvatar(User $user): UserProfile
    {
        return DB::transaction(function () use ($user) {
            $primary = $this->currentPrimary($user);

            if ($primary) {
                Storage::disk('public')->delete($primary->path);
                $primary->delete();
            }

            $next = $user->photos()->orderBy('position')->first();
            $next?->update(['is_primary' => true]);

            return $this->syncPrimaryAvatar($user);
        });
    }

    private function currentPrimary(User $user): ?\App\Models\UserPhoto
    {
        return $user->photos()->where('is_primary', true)->first()
            ?? $user->photos()->orderBy('position')->first();
    }
}
