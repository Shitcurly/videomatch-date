<?php

namespace App\Console\Commands;

use App\Models\Booking;
use App\Services\InAppNotificationService;
use Illuminate\Console\Command;

class SendEventReminders extends Command
{
    protected $signature = 'bookings:send-reminders';

    protected $description = 'Send in-app reminders 10 minutes before themed events start';

    public function handle(InAppNotificationService $notifications): int
    {
        $windowStart = now()->addMinutes(9);
        $windowEnd = now()->addMinutes(11);

        $bookings = Booking::query()
            ->where('status', 'paid')
            ->whereNull('reminder_10m_sent_at')
            ->whereHas('occurrence', function ($q) use ($windowStart, $windowEnd): void {
                $q->where('status', '!=', 'cancelled')
                    ->whereBetween('starts_at', [$windowStart, $windowEnd]);
            })
            ->with(['user', 'occurrence.themedEvent'])
            ->get();

        $sent = 0;

        foreach ($bookings as $booking) {
            $occurrence = $booking->occurrence;
            $event = $occurrence?->themedEvent;

            if (! $occurrence || ! $event || ! $booking->user) {
                continue;
            }

            $startsLabel = $occurrence->starts_at
                ->timezone($event->timezone)
                ->format('g:i A');

            $notifications->send(
                $booking->user,
                'event_reminder',
                'Your themed event starts soon',
                "{$event->title} starts in 10 minutes ({$startsLabel}).",
                "/themed-event-room/{$occurrence->id}",
                [
                    'occurrence_id' => $occurrence->id,
                    'booking_id' => $booking->id,
                    'themed_event_id' => $event->id,
                    'reminder' => '10m',
                ],
            );

            $booking->forceFill(['reminder_10m_sent_at' => now()])->save();
            $sent++;
        }

        if ($sent > 0) {
            $this->info("Sent {$sent} event reminder(s).");
        }

        return self::SUCCESS;
    }
}
