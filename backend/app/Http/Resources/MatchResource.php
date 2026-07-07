<?php

namespace App\Http\Resources;

use App\Models\MatchModel;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MatchModel */
class MatchResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $userId = $request->user()->id;
        $otherId = $this->otherUserId($userId);
        $other = $this->user_one_id === $otherId ? $this->userOne : $this->userTwo;
        $other->loadMissing(['profile', 'introReel']);

        return [
            'id' => $this->id,
            'source' => $this->source,
            'matched_at' => $this->matched_at->toIso8601String(),
            'conversation_id' => $this->conversation?->id,
            'has_messages' => ($this->conversation?->messages_count ?? 0) > 0,
            'other_user' => (new DiscoverProfileResource($other, []))->resolve(),
        ];
    }
}
