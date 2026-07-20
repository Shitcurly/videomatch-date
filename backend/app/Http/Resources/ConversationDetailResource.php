<?php

namespace App\Http\Resources;

use App\Models\Conversation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Conversation */
class ConversationDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $userId = $request->user()->id;
        $match = $this->match;
        $otherId = $match->otherUserId($userId);
        $other = $match->user_one_id === $otherId ? $match->userOne : $match->userTwo;
        $other->load(['profile']);

        $messageCount = $this->messages_count ?? $this->messages()->count();

        $base = (new ConversationResource($this))->resolve($request);

        return array_merge($base, [
            'message_count' => $messageCount,
            'other_user' => (new DiscoverProfileResource($other, $this->contextReasons($match->source)))->resolve($request),
            'viewer' => $this->viewerSummary($request),
            'conversation_health' => $this->healthLabel($messageCount, $base['your_turn'] ?? false),
        ]);
    }

    private function viewerSummary(Request $request): array
    {
        $viewer = $request->user();
        $viewer->loadMissing('profile');

        return [
            'id' => $viewer->id,
            'first_name' => $viewer->first_name,
            'avatar_url' => $viewer->profile?->avatar_path
                ? Storage::disk('public')->url($viewer->profile->avatar_path)
                : null,
        ];
    }

    /** @return string[] */
    private function contextReasons(string $source): array
    {
        return match ($source) {
            'themed_event' => ['Met in a video themed event', 'Mutual interest'],
            default => ['Mutual discover interest', 'Curated match'],
        };
    }

    private function healthLabel(int $messageCount, bool $yourTurn): array
    {
        if ($this->closed_at) {
            return ['label' => 'Closed', 'tone' => 'muted'];
        }

        if ($messageCount >= 10) {
            return ['label' => 'Thriving', 'tone' => 'warm'];
        }

        if ($messageCount >= 3) {
            return ['label' => 'Warming up', 'tone' => 'warm'];
        }

        if ($yourTurn) {
            return ['label' => 'Your turn to reply', 'tone' => 'cool'];
        }

        return ['label' => 'Just matched', 'tone' => 'cool'];
    }
}
