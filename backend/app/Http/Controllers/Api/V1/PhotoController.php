<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserPhoto;
use App\Services\ProfileCompletionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PhotoController extends Controller
{
    public const MAX_PHOTOS = 6;

    public function __construct(
        private ProfileCompletionService $completion,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->payload($request->user()),
            'meta' => ['max' => self::MAX_PHOTOS],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpeg,jpg,png,webp', 'max:5120'],
        ], [
            'photo.required' => 'Choose a photo to upload.',
            'photo.image' => 'The file must be an image.',
            'photo.mimes' => 'Use a JPEG, PNG, or WebP image.',
            'photo.max' => 'The image must be 5 MB or smaller.',
        ]);

        $user = $request->user();

        if ($user->photos()->count() >= self::MAX_PHOTOS) {
            return response()->json([
                'message' => 'You can have up to '.self::MAX_PHOTOS.' photos. Remove one first.',
            ], 422);
        }

        $isFirst = $user->photos()->count() === 0;
        $path = $request->file('photo')->store('photos/'.$user->id, 'public');

        $user->photos()->create([
            'path' => $path,
            'position' => (int) $user->photos()->max('position') + 1,
            'is_primary' => $isFirst,
            'review_status' => 'pending',
        ]);

        $this->syncPrimary($user);

        return response()->json([
            'message' => 'Photo added.',
            'data' => $this->payload($user),
        ], 201);
    }

    public function setPrimary(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $photo = $user->photos()->findOrFail($id);

        $user->photos()->update(['is_primary' => false]);
        $photo->update(['is_primary' => true]);

        $this->syncPrimary($user);

        return response()->json([
            'message' => 'Main photo updated.',
            'data' => $this->payload($user),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $photo = $user->photos()->findOrFail($id);

        Storage::disk('public')->delete($photo->path);
        $wasPrimary = $photo->is_primary;
        $photo->delete();

        if ($wasPrimary) {
            $next = $user->photos()->orderBy('position')->first();
            $next?->update(['is_primary' => true]);
        }

        $this->syncPrimary($user);

        return response()->json([
            'message' => 'Photo removed.',
            'data' => $this->payload($user),
        ]);
    }

    /**
     * Mirror the primary photo into the profile's avatar_path so every existing
     * consumer (discover, salons, admin avatar queue) keeps working unchanged.
     */
    private function syncPrimary(User $user): void
    {
        $primary = $user->photos()->where('is_primary', true)->first()
            ?? $user->photos()->orderBy('position')->first();

        if ($primary && ! $primary->is_primary) {
            $primary->update(['is_primary' => true]);
        }

        $profile = $user->profile()->firstOrCreate(['user_id' => $user->id]);
        $profile->update([
            'avatar_path' => $primary?->path,
            'avatar_review_status' => $primary?->review_status ?? 'pending',
        ]);

        $this->completion->sync($profile->fresh(), $user->introReel);
    }

    /** @return array<int, array<string, mixed>> */
    private function payload(User $user): array
    {
        return $user->photos()->orderBy('position')->get()->map(fn (UserPhoto $p) => [
            'id' => $p->id,
            'url' => Storage::disk('public')->url($p->path),
            'is_primary' => $p->is_primary,
            'review_status' => $p->review_status,
        ])->all();
    }
}
