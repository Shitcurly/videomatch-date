<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\IntroReel;
use App\Models\Message;
use App\Models\UserPhoto;
use App\Models\UserProfile;
use App\Services\AdminActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class MediaReviewController extends Controller
{
    public function __construct(private AdminActionLogger $audit) {}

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

        return response()->json([
            'data' => [
                'avatars' => $avatars,
                'photos' => $photos,
                'intro_reels' => $reels,
                'message_images' => $attachments,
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

        $item = match ($type) {
            'avatar' => $this->decideAvatar($id, $data['decision']),
            'photo' => $this->decidePhoto($id, $data['decision']),
            'intro_reel' => $this->decideReel($id, $data['decision']),
            'message_image' => $this->decideMessageImage($id, $data['decision']),
            default => null,
        };

        if (! $item) {
            return response()->json(['message' => 'Unknown media type.'], 422);
        }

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
    }

    private function decideAvatar(int $userId, string $decision): array
    {
        $profile = UserProfile::where('user_id', $userId)->firstOrFail();

        if ($decision === 'rejected' && $profile->avatar_path) {
            Storage::disk('public')->delete($profile->avatar_path);
            $profile->update([
                'avatar_path' => null,
                'avatar_review_status' => 'rejected',
            ]);
        } else {
            $profile->update(['avatar_review_status' => 'approved']);
        }

        return ['type' => 'avatar', 'id' => $userId, 'status' => $profile->avatar_review_status];
    }

    private function decidePhoto(int $id, string $decision): array
    {
        $photo = UserPhoto::findOrFail($id);

        if ($decision === 'rejected') {
            Storage::disk('public')->delete($photo->path);
            $photo->delete();

            return ['type' => 'photo', 'id' => $id, 'status' => 'rejected'];
        }

        $photo->update(['review_status' => 'approved']);

        return ['type' => 'photo', 'id' => $id, 'status' => $photo->review_status];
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
