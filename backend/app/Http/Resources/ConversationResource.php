<?php

namespace App\Http\Resources;

use App\Models\Conversation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Conversation */
class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $userId = $request->user()->id;
        $match = $this->match;
        $otherId = $match->otherUserId($userId);
        $other = $match->user_one_id === $otherId ? $match->userOne : $match->userTwo;
        $other->load('profile');

        $lastMessage = $this->messages()->latest()->first();

        return [
            'id' => $this->id,
            'closed_at' => $this->closed_at?->toIso8601String(),
            'other_user' => [
                'id' => $other->id,
                'first_name' => $other->first_name,
                'avatar_url' => $other->profile?->avatar_path
                    ? \Storage::disk('public')->url($other->profile->avatar_path)
                    : null,
            ],
            'last_message' => $lastMessage ? [
                'body' => mb_substr($lastMessage->body, 0, 80),
                'type' => $lastMessage->type,
                'created_at' => $lastMessage->created_at->toIso8601String(),
            ] : null,
            'unread_count' => $this->messages()
                ->where('user_id', '!=', $userId)
                ->whereNull('read_at')
                ->count(),
        ];
    }
}
