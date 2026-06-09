<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Queue\SerializesModels;

class NotificationCreated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public User $user,
        public DatabaseNotification $notification,
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('user.'.$this->user->id)];
    }

    public function broadcastAs(): string
    {
        return 'notification.created';
    }

    public function broadcastWith(): array
    {
        /** @var array<string, mixed> $data */
        $data = $this->notification->data;

        return [
            'id' => $this->notification->id,
            'type' => $data['type'],
            'title' => $data['title'],
            'body' => $data['body'],
            'href' => $data['href'] ?? null,
            'meta' => $data['meta'] ?? [],
            'created_at' => $this->notification->created_at->toIso8601String(),
            'unread_count' => $this->user->unreadNotifications()->count(),
        ];
    }
}
