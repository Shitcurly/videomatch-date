<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\UpdateProfileRequest;
use App\Http\Requests\Api\V1\UpdateProfileSectionRequest;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\ProfileCompletionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    public function __construct(
        private ProfileCompletionService $completion,
    ) {}

    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->load(['profile', 'introReel']);

        return response()->json([
            'data' => $this->profilePayload($user),
        ]);
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $profile = $this->ensureProfile($user);
        $profile->update($request->validated());
        $this->completion->sync($profile, $user->introReel);

        $user->refresh()->load(['profile', 'introReel']);

        return response()->json([
            'message' => 'Profile updated.',
            'data' => $this->profilePayload($user),
        ]);
    }

    public function updateSection(UpdateProfileSectionRequest $request, string $section): JsonResponse
    {
        $user = $request->user();
        $profile = $this->ensureProfile($user);

        $incoming = $request->validated('data');
        $existing = $profile->{$section} ?? [];
        $merged = is_array($existing)
            ? array_merge($existing, $incoming)
            : $incoming;

        $profile->update([
            $section => $merged,
        ]);

        $this->completion->sync($profile->fresh(), $user->introReel);

        $user->refresh()->load(['profile', 'introReel']);

        return response()->json([
            'message' => 'Section saved.',
            'data' => $this->profilePayload($user),
        ]);
    }

    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'avatar' => [
                'required',
                'image',
                'mimes:jpeg,jpg,png,webp',
                'max:5120',
            ],
        ], [
            'avatar.required' => 'Choose a photo to upload.',
            'avatar.image' => 'The file must be an image.',
            'avatar.mimes' => 'Use a JPEG, PNG, or WebP image.',
            'avatar.max' => 'The image must be 5 MB or smaller.',
        ]);

        $user = $request->user();
        $profile = $this->ensureProfile($user);

        if ($profile->avatar_path) {
            Storage::disk('public')->delete($profile->avatar_path);
        }

        $path = $request->file('avatar')->store('avatars/'.$user->id, 'public');
        $profile->update([
            'avatar_path' => $path,
            'avatar_review_status' => 'pending',
        ]);
        $this->completion->sync($profile, $user->introReel);

        $user->refresh()->load(['profile', 'introReel']);

        return response()->json([
            'message' => 'Profile photo updated.',
            'data' => $this->profilePayload($user),
        ]);
    }

    public function completion(Request $request): JsonResponse
    {
        $user = $request->user()->load(['profile', 'introReel']);
        $profile = $this->ensureProfile($user);

        return response()->json([
            'data' => $this->completion->calculate($profile, $user->introReel),
        ]);
    }

    private function ensureProfile(User $user): UserProfile
    {
        return $user->profile()->firstOrCreate(['user_id' => $user->id]);
    }

    private function publicAssetUrl(string $path): string
    {
        return url(Storage::disk('public')->url($path));
    }

    private function profilePayload(User $user): array
    {
        $profile = $user->profile;
        $reel = $user->introReel;
        $completion = $profile
            ? $this->completion->calculate($profile, $reel)
            : ['percent' => 0, 'sections' => []];

        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'email' => $user->email,
                'country_code' => $user->country_code,
                'ethnicity_slug' => $user->ethnicity_slug,
                'timezone' => $user->timezone,
            ],
            'profile' => $profile ? [
                'headline' => $profile->headline,
                'bio' => $profile->bio,
                'birth_date' => $profile->birth_date?->format('Y-m-d'),
                'gender' => $profile->gender,
                'avatar_url' => $profile->avatar_path
                    ? $this->publicAssetUrl($profile->avatar_path)
                    : null,
                'appearance' => $profile->appearance ?? [],
                'education' => $profile->education ?? [],
                'personality' => $profile->personality ?? [],
                'skills' => $profile->skills ?? [],
                'completion_percent' => $profile->completion_percent,
            ] : null,
            'intro_reel' => $reel ? [
                'source' => $reel->source,
                'status' => $reel->status,
                'status_message' => $reel->status_message,
                'external_url' => $reel->external_url,
                'video_url' => $reel->file_path
                    ? $this->publicAssetUrl($reel->file_path)
                    : null,
                'duration_seconds' => $reel->duration_seconds,
            ] : null,
            'completion' => $completion,
        ];
    }
}
