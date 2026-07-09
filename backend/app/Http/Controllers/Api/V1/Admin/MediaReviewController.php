<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Events\PhotoModerated;
use App\Http\Controllers\Controller;
use App\Models\AdminActionLog;
use App\Models\IntroReel;
use App\Models\Message;
use App\Models\User;
use App\Models\UserPhoto;
use App\Models\UserProfile;
use App\Services\AdminActionLogger;
use App\Services\PhotoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class MediaReviewController extends Controller
{
    public function __construct(
        private AdminActionLogger $audit,
        private PhotoService $photos,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status', 'pending');

        $avatars = UserProfile::query()
            ->where('avatar_review_status', $status)
            ->whereNotNull('avatar_path')
            ->with('user:id,name,email')
            ->latest('updated_at')
            ->limit(50)
            ->get()
            ->map(fn (UserProfile $profile) => [
                'id' => $profile->user_id,
                'type' => 'avatar',
                'user' => [
                    'id' => $profile->user->id,
                    'name' => $profile->user->name,
                    'email' => $profile->user->email,
                ],
                'url' => Storage::disk('public')->url($profile->avatar_path),
                'review_status' => $profile->avatar_review_status,
                'updated_at' => $profile->updated_at?->toIso8601String(),
            ]);

        $reels = IntroReel::query()
            ->where('moderation_status', $status)
            ->with('user:id,name,email')
            ->latest('updated_at')
            ->limit(50)
            ->get()
            ->map(fn (IntroReel $reel) => [
                'id' => $reel->id,
                'type' => 'intro_reel',
                'user' => [
                    'id' => $reel->user->id,
                    'name' => $reel->user->name,
                    'email' => $reel->user->email,
                ],
                'url' => $reel->file_path
                    ? Storage::disk('public')->url($reel->file_path)
                    : $reel->external_url,
                'source' => $reel->source,
                'review_status' => $reel->moderation_status,
                'updated_at' => $reel->updated_at?->toIso8601String(),
            ]);

        $attachments = Message::query()
            ->where('attachment_review_status', $status)
            ->whereNotNull('attachment_path')
            ->where('attachment_mime', 'like', 'image/%')
            ->with('user:id,name,email')
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(fn (Message $message) => [
                'id' => $message->id,
                'type' => 'message_image',
                'conversation_id' => $message->conversation_id,
                'user' => [
                    'id' => $message->user->id,
                    'name' => $message->user->name,
                    'email' => $message->user->email,
                ],
                'url' => $message->attachmentUrl(),
                'review_status' => $message->attachment_review_status,
                'updated_at' => $message->created_at?->toIso8601String(),
            ]);

        // Non-primary gallery photos (the primary photo is reviewed via the avatar queue).
        $photos = UserPhoto::query()
            ->where('review_status', $status)
            ->where('is_primary', false)
            ->with('user:id,name,email')
            ->latest('updated_at')
            ->limit(50)
            ->get()
            ->map(fn (UserPhoto $photo) => [
                'id' => $photo->id,
                'type' => 'photo',
                'user' => [
                    'id' => $photo->user->id,
                    'name' => $photo->user->name,
                    'email' => $photo->user->email,
                ],
                'url' => Storage::disk('public')->url($photo->path),
                'review_status' => $photo->review_status,
                'updated_at' => $photo->updated_at?->toIso8601String(),
            ]);

        // Recent review decisions for an at-a-glance audit trail in the queue UI.
        $history = AdminActionLog::query()
            ->where('action', 'media.reviewed')
            ->orderByDesc('id')
            ->limit(15)
            ->get()
            ->map(fn (AdminActionLog $log) => [
                'id' => $log->id,
                'actor' => $log->actor_label,
                'media_type' => $log->resource_type,
                'media_id' => $log->resource_id,
                'decision' => $log->metadata['decision'] ?? null,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'data' => [
                'avatars' => $avatars,
                'photos' => $photos,
                'intro_reels' => $reels,
                'message_images' => $attachments,
                'history' => $history,
            ],
            'meta' => [
                'total' => $avatars->count() + $photos->count()
                    + $reels->count() + $attachments->count(),
            ],
        ]);
    }

    public function decide(Request $request, string $type, int $id): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in(['approved', 'rejected'])],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        if (! in_array($type, ['avatar', 'photo', 'intro_reel', 'message_image'], true)) {
            return response()->json(['message' => 'Unknown media type.'], 422);
        }

        // Optimistic locking: the whole decision runs in one transaction and
        // takes a row lock on the target. If another moderator already moved it
        // out of "pending" we bail with 409 so we never double-review or 500 on
        // an already-deleted row.
        return DB::transaction(function () use ($request, $type, $id, $data) {
            if (! $this->lockPending($type, $id)) {
                return response()->json([
                    'message' => 'This item was already reviewed by another moderator.',
                ], 409);
            }

            $item = match ($type) {
                'avatar' => $this->decideAvatar($id, $data['decision']),
                'photo' => $this->decidePhoto($id, $data['decision']),
                'intro_reel' => $this->decideReel($id, $data['decision']),
                'message_image' => $this->decideMessageImage($id, $data['decision']),
            };

            $this->audit->log(
                $request,
                'media.reviewed',
                $type,
                $id,
                ['decision' => $data['decision'], 'notes' => $data['notes'] ?? null],
            );

            return response()->json([
                'message' => 'Review recorded.',
                'data' => $item,
            ]);
        });
    }

    /**
     * Row-lock the target and confirm it is still pending. Returns false if the
     * item is missing or already decided, so a concurrent moderator loses the race.
     */
    private function lockPending(string $type, int $id): bool
    {
        return match ($type) {
            'avatar' => optional(
                UserProfile::where('user_id', $id)->lockForUpdate()->first()
            )->avatar_review_status === 'pending',
            'photo' => optional(
                UserPhoto::whereKey($id)->lockForUpdate()->first()
            )->review_status === 'pending',
            'intro_reel' => optional(
                IntroReel::whereKey($id)->lockForUpdate()->first()
            )->moderation_status === 'pending',
            'message_image' => optional(
                Message::whereKey($id)->lockForUpdate()->first()
            )->attachment_review_status === 'pending',
            default => false,
        };
    }

    private function decideAvatar(int $userId, string $decision): array
    {
        // The avatar is the user's primary photo. Route the decision through
        // PhotoService so the primary user_photos row AND the mirrored
        // avatar_path/avatar_review_status transition together (atomically),
        // otherwise the gallery keeps showing "In review" after an approval.
        $user = User::findOrFail($userId);

        $profile = $decision === 'rejected'
            ? $this->photos->rejectAvatar($user)
            : $this->photos->approveAvatar($user);

        $status = $decision === 'rejected'
            ? 'rejected'
            : ($profile->avatar_review_status ?? 'approved');

        event(new PhotoModerated($user, 'avatar', $userId, $status));

        return [
            'type' => 'avatar',
            'id' => $userId,
            'status' => $status,
        ];
    }

    private function decidePhoto(int $id, string $decision): array
    {
        return DB::transaction(function () use ($id, $decision) {
            $photo = UserPhoto::findOrFail($id);
            $user = $photo->user;

            if ($decision === 'rejected') {
                Storage::disk('public')->delete($photo->path);
                $wasPrimary = (bool) $photo->is_primary;
                $photo->delete();

                // Deleting the primary must promote a new one and re-mirror.
                if ($wasPrimary && $user) {
                    $this->photos->syncPrimaryAvatar($user);
                }

                if ($user) {
                    event(new PhotoModerated($user, 'photo', $id, 'rejected'));
                }

                return ['type' => 'photo', 'id' => $id, 'status' => 'rejected'];
            }

            $photo->update(['review_status' => 'approved']);

            // Keep the avatar in sync if the approved photo is the primary.
            if ($photo->is_primary && $user) {
                $this->photos->syncPrimaryAvatar($user);
            }

            if ($user) {
                event(new PhotoModerated($user, 'photo', $id, 'approved'));
            }

            return ['type' => 'photo', 'id' => $id, 'status' => $photo->review_status];
        });
    }

    private function decideReel(int $id, string $decision): array
    {
        $reel = IntroReel::findOrFail($id);

        if ($decision === 'rejected') {
            if ($reel->file_path) {
                Storage::disk('public')->delete($reel->file_path);
            }
            $reel->update(['moderation_status' => 'rejected', 'status' => 'rejected']);
        } else {
            $reel->update(['moderation_status' => 'approved', 'status' => 'ready']);
        }

        return ['type' => 'intro_reel', 'id' => $id, 'status' => $reel->moderation_status];
    }

    private function decideMessageImage(int $id, string $decision): array
    {
        $message = Message::findOrFail($id);
        $message->update([
            'attachment_review_status' => $decision === 'approved' ? 'approved' : 'rejected',
        ]);

        if ($decision === 'rejected') {
            if ($message->attachment_path) {
                Storage::disk('public')->delete($message->attachment_path);
            }
            $message->update([
                'attachment_path' => null,
                'attachment_mime' => null,
                'attachment_name' => null,
                'attachment_size' => null,
            ]);
        }

        return ['type' => 'message_image', 'id' => $id, 'status' => $message->attachment_review_status];
    }
}
