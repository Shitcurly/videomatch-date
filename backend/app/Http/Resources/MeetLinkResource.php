<?php

namespace App\Http\Resources;

use App\Models\MeetLink;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MeetLink */
class MeetLinkResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'conversation_id' => $this->conversation_id,
            'provider' => $this->provider ?? 'google',
            'room_name' => $this->room_name,
            'url' => $this->url,
            'meeting_code' => $this->meeting_code,
            'expires_at' => $this->expires_at?->toIso8601String(),
            'revoked_at' => $this->revoked_at?->toIso8601String(),
            'is_active' => $this->isActive(),
            'is_mine' => $this->created_by_user_id === $request->user()?->id,
            'created_by_user_id' => $this->created_by_user_id,
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
