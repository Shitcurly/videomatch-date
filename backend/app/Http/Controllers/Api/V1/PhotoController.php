<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserPhoto;
use App\Services\PhotoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class PhotoController extends Controller
{
    public const MAX_PHOTOS = 6;

    public function __construct(
        private PhotoService $photos,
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

        // Fast path: reject before touching disk when already at the cap.
        if ($user->photos()->count() >= self::MAX_PHOTOS) {
            return response()->json([
                'message' => 'You can have up to '.self::MAX_PHOTOS.' photos. Remove one first.',
            ], 422);
        }

        $path = $request->file('photo')->store('photos/'.$user->id, 'public');

        try {
            DB::transaction(function () use ($user, $path) {
                // Re-check under a row lock so concurrent uploads can't exceed the
                // cap (check-then-insert would otherwise race).
                $count = $user->photos()->lockForUpdate()->count();
                if ($count >= self::MAX_PHOTOS) {
                    throw ValidationException::withMessages([
                        'photo' => 'You can have up to '.self::MAX_PHOTOS.' photos. Remove one first.',
                    ]);
                }

                $user->photos()->create([
                    'path' => $path,
                    'position' => (int) $user->photos()->max('position') + 1,
                    'is_primary' => $count === 0,
                    'review_status' => 'pending',
                ]);

                $this->photos->syncPrimaryAvatar($user);
            });
        } catch (\Throwable $e) {
            // The DB write rolled back — don't leave the uploaded file orphaned.
            Storage::disk('public')->delete($path);
            throw $e;
        }

        return response()->json([
            'message' => 'Photo added.',
            'data' => $this->payload($user),
        ], 201);
    }

    public function setPrimary(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $photo = $user->photos()->findOrFail($id);

        DB::transaction(function () use ($user, $photo) {
            $user->photos()->update(['is_primary' => false]);
            $photo->update(['is_primary' => true]);

            $this->photos->syncPrimaryAvatar($user);
        });

        return response()->json([
            'message' => 'Main photo updated.',
            'data' => $this->payload($user),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $photo = $user->photos()->findOrFail($id);

        DB::transaction(function () use ($user, $photo) {
            Storage::disk('public')->delete($photo->path);
            $wasPrimary = $photo->is_primary;
            $photo->delete();

            if ($wasPrimary) {
                $next = $user->photos()->orderBy('position')->first();
                $next?->update(['is_primary' => true]);
            }

            $this->photos->syncPrimaryAvatar($user);
        });

        return response()->json([
            'message' => 'Photo removed.',
            'data' => $this->payload($user),
        ]);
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
