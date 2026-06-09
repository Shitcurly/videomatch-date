<?php

namespace App\Services;

use App\Events\NotificationCreated;
use App\Models\User;
use App\Notifications\InAppNotification;
use App\Notifications\WebPushAlert;

class InAppNotificationService
{
    public function send(
        User $user,
        string $type,
        string $title,
        string $body,
        ?string $href = null,
        array $meta = [],
    ): void {
        $user->notify(new InAppNotification($type, $title, $body, $href, $meta));

        $notification = $user->notifications()->latest('created_at')->first();
        if (! $notification) {
            return;
        }

        broadcast(new NotificationCreated($user->fresh() ?? $user, $notification));

        // Fan out to browser push (queued) for users who opted in, so they're
        // reachable even when the tab is closed.
        if ($user->pushSubscriptions()->exists()) {
            $user->notify(new WebPushAlert($title, $body, $href, $type));
        }
    }

    public function sendToId(
        int $userId,
        string $type,
        string $title,
        string $body,
        ?string $href = null,
        array $meta = [],
    ): void {
        $user = User::find($userId);
        if ($user) {
            $this->send($user, $type, $title, $body, $href, $meta);
        }
    }
}
