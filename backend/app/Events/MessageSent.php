<?php

namespace App\Events;

use App\Models\Message;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MessageSent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public Message $message,
        public int $recipientId,
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('conversation.'.$this->message->conversation_id),
            new PrivateChannel('user.'.$this->recipientId),
        ];
    }

    public function broadcastAs(): string
    {
        return 'message.sent';
    }

    public function broadcastWith(): array
    {
        $payload = [
            'id' => $this->message->id,
            'conversation_id' => $this->message->conversation_id,
            'user_id' => $this->message->user_id,
            'body' => $this->message->body,
            'type' => $this->message->type,
            'created_at' => $this->message->created_at->toIso8601String(),
        ];

        if ($this->message->type === 'meet_link' && $this->message->relationLoaded('meetLink') && $this->message->meetLink) {
            $payload['meet_link'] = [
                'id' => $this->message->meetLink->id,
                'url' => $this->message->meetLink->url,
                'meeting_code' => $this->message->meetLink->meeting_code,
                'expires_at' => $this->message->meetLink->expires_at?->toIso8601String(),
                'is_active' => $this->message->meetLink->isActive(),
            ];
        }

        return $payload;
    }
}
