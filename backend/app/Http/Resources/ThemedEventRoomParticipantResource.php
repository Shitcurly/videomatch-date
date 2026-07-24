<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class ThemedEventRoomParticipantResource extends JsonResource
{
    public function __construct(
        User $resource,
        private array $reasons = [],
        private array $roomMeta = [],
    ) {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        $profile = $this->profile;

        return array_merge(
            (new DiscoverProfileResource($this->resource, $this->reasons))->resolve(),
            [
                'gender' => $profile?->gender,
                'ethnicity_slug' => $this->ethnicity_slug,
                'timezone' => $this->timezone,
                'state' => $this->state,
                'city' => $this->city,
                'postal_code' => $this->postal_code,
                'appearance' => $profile?->appearance ?? [],
                'education' => $profile?->education ?? [],
                'personality' => $profile?->personality ?? [],
                'skills' => $profile?->skills ?? [],
            ],
            $this->roomMeta,
        );
    }
}
