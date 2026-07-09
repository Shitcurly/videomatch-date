<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Fired when a moderator approves or rejects a user's avatar or gallery photo.
 * Broadcasts to the owner so the profile gallery can flip "In review" → visible
 * (or drop a rejected photo) in real time.
 */
class PhotoModerated implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * @param  'avatar'|'photo'  $mediaType
     * @param  'approved'|'rejected'  $status
     */
    public function __construct(
        public User $user,
        public string $mediaType,
        public int $mediaId,
        public string $status,
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('user.'.$this->user->id)];
    }

    public function broadcastAs(): string
    {
        return 'photo.moderated';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return [
            'type' => $this->mediaType,
            'id' => $this->mediaId,
            'status' => $this->status,
        ];
    }
}
