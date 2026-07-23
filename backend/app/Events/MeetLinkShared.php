<?php

namespace App\Events;

use App\Models\MeetLink;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MeetLinkShared implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public MeetLink $meetLink,
        public int $recipientId,
        public string $creatorName,
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('conversation.'.$this->meetLink->conversation_id),
            new PrivateChannel('user.'.$this->recipientId),
        ];
    }

    public function broadcastAs(): string
    {
        return 'meet_link.shared';
    }

    public function broadcastWith(): array
    {
        return [
            'meet_link_id' => $this->meetLink->id,
            'conversation_id' => $this->meetLink->conversation_id,
            'provider' => $this->meetLink->provider ?? 'google',
            'room_name' => $this->meetLink->room_name,
            'url' => $this->meetLink->url,
            'meeting_code' => $this->meetLink->meeting_code,
            'expires_at' => $this->meetLink->expires_at?->toIso8601String(),
            'created_by_user_id' => $this->meetLink->created_by_user_id,
            'creator_name' => $this->creatorName,
            'message' => ($this->meetLink->provider ?? 'google') === 'daily'
                ? "{$this->creatorName} started a private video call."
                : "{$this->creatorName} shared a Google Meet link.",
        ];
    }
}
