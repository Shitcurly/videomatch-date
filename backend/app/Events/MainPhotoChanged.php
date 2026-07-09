<?php

namespace App\Events;

use App\Models\User;
use App\Models\UserPhoto;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

/**
 * Fired when a user's canonical main photo (avatar) changes. Broadcasts to the
 * owner so any client showing their avatar can refresh without a reload.
 */
class MainPhotoChanged implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public User $user,
        public ?UserPhoto $photo,
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('user.'.$this->user->id)];
    }

    public function broadcastAs(): string
    {
        return 'photo.main_changed';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return [
            'photo_id' => $this->photo?->id,
            'avatar_url' => $this->photo
                ? Storage::disk('public')->url($this->photo->path)
                : null,
            'review_status' => $this->photo?->review_status,
        ];
    }
}
