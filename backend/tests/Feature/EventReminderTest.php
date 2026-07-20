<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\ThemedEvent;
use App\Models\ThemedEventOccurrence;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class EventReminderTest extends TestCase
{
    use RefreshDatabase;

    public function test_command_sends_ten_minute_reminder_once(): void
    {
        Carbon::setTestNow('2026-07-20 16:50:00');

        $user = User::factory()->create();
        $occurrence = $this->createOccurrence(
            startsAt: Carbon::parse('2026-07-20 17:00:00'),
            endsAt: Carbon::parse('2026-07-20 18:00:00'),
        );

        $booking = Booking::create([
            'user_id' => $user->id,
            'themed_event_occurrence_id' => $occurrence->id,
            'status' => 'paid',
            'amount_cents' => 1500,
            'currency' => 'usd',
            'paid_at' => now()->subDay(),
        ]);

        $this->artisan('bookings:send-reminders')->assertSuccessful();

        $this->assertNotNull($booking->fresh()->reminder_10m_sent_at);
        $this->assertSame(1, $user->fresh()->notifications()->count());

        $notification = $user->fresh()->notifications()->first();
        $this->assertSame('event_reminder', data_get($notification->data, 'type'));
        $this->assertStringContainsString('starts in 10 minutes', data_get($notification->data, 'body'));

        $this->artisan('bookings:send-reminders')->assertSuccessful();
        $this->assertSame(1, $user->fresh()->notifications()->count());

        Carbon::setTestNow();
    }

    public function test_command_skips_events_outside_ten_minute_window(): void
    {
        Carbon::setTestNow('2026-07-20 16:00:00');

        $user = User::factory()->create();
        $occurrence = $this->createOccurrence(
            startsAt: Carbon::parse('2026-07-20 17:00:00'),
            endsAt: Carbon::parse('2026-07-20 18:00:00'),
        );

        Booking::create([
            'user_id' => $user->id,
            'themed_event_occurrence_id' => $occurrence->id,
            'status' => 'paid',
            'amount_cents' => 1500,
            'currency' => 'usd',
            'paid_at' => now()->subDay(),
        ]);

        $this->artisan('bookings:send-reminders')->assertSuccessful();

        $this->assertSame(0, $user->fresh()->notifications()->count());

        Carbon::setTestNow();
    }

    private function createOccurrence(Carbon $startsAt, Carbon $endsAt): ThemedEventOccurrence
    {
        $themedEvent = ThemedEvent::create([
            'slug' => 'reminder-test',
            'title' => 'Reminder Test Event',
            'day_of_week' => 1,
            'start_time' => '17:00:00',
            'end_time' => '18:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 1500,
            'capacity' => 10,
            'is_active' => true,
        ]);

        return ThemedEventOccurrence::create([
            'themed_event_id' => $themedEvent->id,
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'seats_total' => 10,
            'seats_booked' => 1,
            'status' => 'scheduled',
        ]);
    }
}
