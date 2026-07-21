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
            'client_message_id' => $this->message->client_message_id,
            'conversation_id' => $this->message->conversation_id,
            'user_id' => $this->message->user_id,
            'body' => $this->message->body,
            'payload' => $this->message->payload,
            'type' => $this->message->type,
            'created_at' => $this->message->created_at->toIso8601String(),
        ];

        // loadMissing keeps this correct even when the event is processed off
        // the queue, where eager-loaded relations are not preserved.
        if ($this->message->type === 'meet_link') {
            $this->message->loadMissing('meetLink');
        }

        if ($attachment = $this->message->attachmentPayload()) {
            $payload['attachment'] = $attachment;
        }

        if ($this->message->reply_to_message_id) {
            $this->message->loadMissing('replyTo');
            if ($this->message->replyTo) {
                $payload['reply_to'] = [
                    'id' => $this->message->replyTo->id,
                    'user_id' => $this->message->replyTo->user_id,
                    'type' => $this->message->replyTo->type,
                    'preview' => $this->message->replyTo->previewText(),
                ];
            }
        }

        if ($this->message->type === 'meet_link' && $this->message->meetLink) {
            $payload['meet_link'] = [
                'id' => $this->message->meetLink->id,
                'conversation_id' => $this->message->meetLink->conversation_id,
                'provider' => $this->message->meetLink->provider ?? 'google',
                'room_name' => $this->message->meetLink->room_name,
                'url' => $this->message->meetLink->url,
                'meeting_code' => $this->message->meetLink->meeting_code,
                'expires_at' => $this->message->meetLink->expires_at?->toIso8601String(),
                'is_active' => $this->message->meetLink->isActive(),
                'created_by_user_id' => $this->message->meetLink->created_by_user_id,
            ];
        }

        return $payload;
    }
}
