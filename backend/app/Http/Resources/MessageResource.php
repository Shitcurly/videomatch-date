<?php

namespace App\Http\Resources;

use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Message */
class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'client_message_id' => $this->client_message_id,
            'user_id' => $this->user_id,
            'body' => $this->deleted_at ? '' : $this->body,
            'type' => $this->type,
            'is_mine' => $this->user_id === $request->user()->id,
            'read_at' => $this->read_at?->toIso8601String(),
            'edited_at' => $this->edited_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
            'created_at' => $this->created_at->toIso8601String(),
            'meet_link' => $this->when(
                $this->type === 'meet_link' && $this->relationLoaded('meetLink') && $this->meetLink,
                fn () => new MeetLinkResource($this->meetLink),
            ),
            'attachment' => $this->attachmentPayload(),
            'reactions' => $this->reactionSummary($request->user()?->id),
            'reply_to' => $this->when(
                (bool) $this->reply_to_message_id && $this->relationLoaded('replyTo') && $this->replyTo,
                fn () => [
                    'id' => $this->replyTo->id,
                    'user_id' => $this->replyTo->user_id,
                    'type' => $this->replyTo->type,
                    'preview' => $this->replyTo->previewText(),
                ],
            ),
        ];
    }
}
