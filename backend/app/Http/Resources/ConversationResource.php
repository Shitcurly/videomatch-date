<?php

namespace App\Http\Resources;

use App\Models\Conversation;
use App\Models\Message;
use App\Support\MediaVisibility;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Conversation */
class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $userId = $request->user()->id;
        $match = $this->match;
        $otherId = $match->otherUserId($userId);
        $other = $match->user_one_id === $otherId ? $match->userOne : $match->userTwo;

        /** @var Message|null $lastMessage */
        $lastMessage = $this->relationLoaded('latestMessage')
            ? $this->latestMessage
            : $this->messages()->latest()->first();

        $unreadCount = $this->unread_count ?? $this->messages()
            ->where('user_id', '!=', $userId)
            ->whereNull('read_at')
            ->count();

        $yourTurn = $this->isYourTurn($userId, $lastMessage);

        $isPinned = (bool) ($this->is_pinned ?? false);

        return [
            'id' => $this->id,
            'is_pinned' => $isPinned,
            'closed_at' => $this->closed_at?->toIso8601String(),
            'match_source' => $match->source,
            'matched_at' => $match->matched_at->toIso8601String(),
            'your_turn' => $yourTurn,
            'other_user' => [
                'id' => $other->id,
                'first_name' => $other->first_name,
                'headline' => $other->profile?->headline,
                'avatar_url' => $other->profile?->avatar_path
                    && MediaVisibility::visible($other->profile->avatar_review_status)
                    ? Storage::disk('public')->url($other->profile->avatar_path)
                    : null,
            ],
            'last_message' => $lastMessage ? [
                'body' => $this->previewBody($lastMessage),
                'type' => $lastMessage->type,
                'user_id' => $lastMessage->user_id,
                'created_at' => $lastMessage->created_at->toIso8601String(),
            ] : null,
            'unread_count' => $unreadCount,
            'sort_priority' => $this->sortPriority($unreadCount, $yourTurn, $isPinned),
        ];
    }

    private function isYourTurn(int $userId, ?Message $lastMessage): bool
    {
        if ($this->closed_at) {
            return false;
        }

        if (! $lastMessage) {
            return true;
        }

        if ($lastMessage->type === 'system') {
            return true;
        }

        return $lastMessage->user_id !== $userId;
    }

    private function previewBody(Message $message): string
    {
        return match ($message->type) {
            'meet_link' => 'Shared a Google Meet link',
            'image' => $message->body !== '' ? '📷 '.mb_substr($message->body, 0, 78) : '📷 Photo',
            'voice' => '🎤 Voice message',
            'gif' => 'GIF',
            'sticker' => 'Sticker',
            'closure' => 'Closed the conversation',
            default => mb_substr($message->previewText(), 0, 80),
        };
    }

    private function sortPriority(int $unreadCount, bool $yourTurn, bool $isPinned): int
    {
        $priority = 0;

        if ($isPinned) {
            $priority += 2000;
        }

        if ($unreadCount > 0) {
            $priority += 1000;
        }

        if ($yourTurn) {
            $priority += 500;
        }

        if ($this->last_message_at) {
            $priority += min(499, (int) floor($this->last_message_at->timestamp / 86_400));
        }

        return $priority;
    }
}
