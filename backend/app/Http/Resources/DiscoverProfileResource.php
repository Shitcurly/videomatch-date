<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Support\MediaVisibility;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin User */
class DiscoverProfileResource extends JsonResource
{
    public function __construct(
        User $resource,
        private array $reasons = [],
    ) {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        $profile = $this->profile;
        $reel = $this->relationLoaded('introReel') ? $this->introReel : null;

        $avatarVisible = $profile?->avatar_path
            && MediaVisibility::visible($profile->avatar_review_status);
        $reelVisible = $reel
            && $reel->status === 'ready'
            && MediaVisibility::visible($reel->moderation_status);

        return [
            'id' => $this->id,
            'first_name' => $this->first_name,
            'age' => $profile?->age(),
            'headline' => $profile?->headline,
            'bio' => $profile?->bio ? mb_substr($profile->bio, 0, 160) : null,
            'avatar_url' => $avatarVisible
                ? Storage::disk('public')->url($profile->avatar_path)
                : null,
            'photos' => $this->relationLoaded('photos')
                ? $this->photos
                    ->filter(fn ($p) => MediaVisibility::visible($p->review_status))
                    ->map(fn ($p) => [
                        'id' => $p->id,
                        'url' => Storage::disk('public')->url($p->path),
                        'is_primary' => $p->is_primary,
                    ])->values()->all()
                : [],
            'completion_percent' => $profile?->completion_percent ?? 0,
            'intro_reel' => $reelVisible ? [
                'video_url' => $reel->file_path
                    ? Storage::disk('public')->url($reel->file_path)
                    : null,
                'external_url' => $reel->external_url,
                'source' => $reel->source,
            ] : null,
            'reasons' => $this->reasons,
        ];
    }

    public static function collectionWithReasons($items): array
    {
        return collect($items)->map(fn ($item) => (new self($item['user'], $item['reasons']))->resolve())->all();
    }
}
