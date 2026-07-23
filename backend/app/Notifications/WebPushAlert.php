<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

/**
 * Sends a browser push notification. Queued so the outbound HTTP call to the
 * push service never blocks the API request.
 */
class WebPushAlert extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private string $title,
        private string $body,
        private ?string $href = null,
        private string $type = 'message',
    ) {}

    /**
     * @return array<int, class-string>
     */
    public function via(object $notifiable): array
    {
        return [WebPushChannel::class];
    }

    public function toWebPush(object $notifiable, Notification $notification): WebPushMessage
    {
        $frontend = rtrim((string) config('videomatch.frontend_url'), '/');
        $icon = $frontend.'/icon-192.png';

        return (new WebPushMessage)
            ->title($this->title)
            ->icon($icon)
            ->badge($icon)
            ->body($this->body)
            ->tag($this->type)
            ->data([
                'url' => $this->href ? $frontend.$this->href : $frontend,
                'type' => $this->type,
            ]);
    }
}
