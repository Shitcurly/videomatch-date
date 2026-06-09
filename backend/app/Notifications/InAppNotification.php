<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

class InAppNotification extends Notification
{
    public function __construct(
        public string $activityType,
        public string $title,
        public string $body,
        public ?string $href = null,
        public array $meta = [],
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toDatabase(object $notifiable): array
    {
        return [
            'type' => $this->activityType,
            'title' => $this->title,
            'body' => $this->body,
            'href' => $this->href,
            'meta' => $this->meta,
        ];
    }
}
