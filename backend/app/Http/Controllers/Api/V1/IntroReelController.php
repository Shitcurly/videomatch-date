<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreIntroReelRequest;
use App\Models\IntroReel;
use App\Models\User;
use App\Services\ProfileCompletionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class IntroReelController extends Controller
{
    public function __construct(
        private ProfileCompletionService $completion,
    ) {}

    public function show(Request $request): JsonResponse
    {
        $reel = $request->user()->introReel;

        return response()->json([
            'data' => $reel ? $this->reelPayload($reel) : null,
        ]);
    }

    public function store(StoreIntroReelRequest $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(['user_id' => $user->id]);

        $existing = $user->introReel;
        if ($existing) {
            $this->deleteReelFiles($existing);
            $existing->delete();
        }

        if ($request->hasFile('video')) {
            $path = $request->file('video')->store('intro-reels/'.$user->id, 'public');
            $reel = IntroReel::create([
                'user_id' => $user->id,
                'source' => 'upload',
                'file_path' => $path,
                'status' => 'ready',
                'moderation_status' => 'pending',
                'status_message' => null,
            ]);
        } else {
            $url = $request->validated('external_url');
            $source = str_contains($url, 'vimeo') ? 'vimeo' : 'youtube';
            $reel = IntroReel::create([
                'user_id' => $user->id,
                'source' => $source,
                'external_url' => $url,
                'status' => 'ready',
                'moderation_status' => 'pending',
            ]);
        }

        $this->completion->sync($profile, $reel);

        return response()->json([
            'message' => 'Intro reel saved.',
            'data' => $this->reelPayload($reel),
        ], 201);
    }

    public function destroy(Request $request): JsonResponse
    {
        $user = $request->user();
        $reel = $user->introReel;

        if ($reel) {
            $this->deleteReelFiles($reel);
            $reel->delete();
        }

        $profile = $user->profile()->firstOrCreate(['user_id' => $user->id]);
        $this->completion->sync($profile, null);

        return response()->json(['message' => 'Intro reel removed.']);
    }

    private function deleteReelFiles(IntroReel $reel): void
    {
        if ($reel->file_path) {
            Storage::disk('public')->delete($reel->file_path);
        }
        if ($reel->thumbnail_path) {
            Storage::disk('public')->delete($reel->thumbnail_path);
        }
    }

    private function reelPayload(IntroReel $reel): array
    {
        return [
            'source' => $reel->source,
            'status' => $reel->status,
            'status_message' => $reel->status_message,
            'external_url' => $reel->external_url,
            'video_url' => $reel->file_path
                ? Storage::disk('public')->url($reel->file_path)
                : null,
            'duration_seconds' => $reel->duration_seconds,
        ];
    }
}
