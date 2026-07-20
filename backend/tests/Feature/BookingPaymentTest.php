<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\ThemedEvent;
use App\Models\ThemedEventOccurrence;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BookingPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_marks_paid_in_dev_mode(): void
    {
        config(['stripe.secret' => null, 'stripe.webhook_secret' => null]);

        $user = User::factory()->create();
        $occurrence = $this->createBookableOccurrence();

        Sanctum::actingAs($user);

        $this->postJson('/api/v1/bookings/checkout', [
            'occurrence_id' => $occurrence->id,
        ])
            ->assertOk()
            ->assertJsonPath('dev_mode', true)
            ->assertJsonPath('data.status', 'paid');

        $this->assertDatabaseHas('bookings', [
            'user_id' => $user->id,
            'themed_event_occurrence_id' => $occurrence->id,
            'status' => 'paid',
        ]);

        $this->assertSame(1, $occurrence->fresh()->seats_booked);
    }

    public function test_user_can_cancel_pending_booking(): void
    {
        $user = User::factory()->create();
        $occurrence = $this->createBookableOccurrence();

        $booking = Booking::create([
            'user_id' => $user->id,
            'themed_event_occurrence_id' => $occurrence->id,
            'status' => 'pending',
            'amount_cents' => 1500,
            'currency' => 'usd',
        ]);

        Sanctum::actingAs($user);

        $this->deleteJson("/api/v1/bookings/{$booking->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Booking cancelled.');

        $this->assertSame('cancelled', $booking->fresh()->status);
    }

    public function test_can_rebook_a_previously_cancelled_occurrence(): void
    {
        config(['stripe.secret' => null, 'stripe.webhook_secret' => null]);

        $user = User::factory()->create();
        $occurrence = $this->createBookableOccurrence();

        // A leftover cancelled row (manual cancel or expired checkout) must not
        // block a fresh booking — the unique (user, occurrence) constraint would
        // otherwise turn the re-checkout INSERT into a 500.
        Booking::create([
            'user_id' => $user->id,
            'themed_event_occurrence_id' => $occurrence->id,
            'status' => 'cancelled',
            'amount_cents' => 1500,
            'currency' => 'usd',
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/v1/bookings/checkout', [
            'occurrence_id' => $occurrence->id,
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'paid');

        // Still exactly one row, now paid — the cancelled row was revived.
        $this->assertSame(1, Booking::where('user_id', $user->id)
            ->where('themed_event_occurrence_id', $occurrence->id)
            ->count());
        $this->assertSame(1, $occurrence->fresh()->seats_booked);
    }

    public function test_can_reserve_a_seat_while_the_themed_event_is_live(): void
    {
        config(['stripe.secret' => null, 'stripe.webhook_secret' => null]);

        $user = User::factory()->create();
        // Started 10 minutes ago, still running for another 50 minutes.
        $occurrence = $this->createBookableOccurrence(
            startsAt: now()->subMinutes(10),
            endsAt: now()->addMinutes(50),
        );

        $this->assertTrue($occurrence->isBookable());
        $this->assertSame('live', $occurrence->roomPhase());

        Sanctum::actingAs($user);

        $this->postJson('/api/v1/bookings/checkout', [
            'occurrence_id' => $occurrence->id,
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'paid');

        $this->assertSame(1, $occurrence->fresh()->seats_booked);
    }

    public function test_cannot_reserve_a_seat_after_the_themed_event_has_ended(): void
    {
        config(['stripe.secret' => null, 'stripe.webhook_secret' => null]);

        $user = User::factory()->create();
        $occurrence = $this->createBookableOccurrence(
            startsAt: now()->subHours(2),
            endsAt: now()->subHour(),
        );

        $this->assertFalse($occurrence->isBookable());

        Sanctum::actingAs($user);

        $this->postJson('/api/v1/bookings/checkout', [
            'occurrence_id' => $occurrence->id,
        ])->assertStatus(422);
    }

    public function test_payment_config_reports_dev_mode(): void
    {
        config(['stripe.secret' => null]);

        $this->getJson('/api/v1/payments/config')
            ->assertOk()
            ->assertJsonPath('data.stripe_enabled', false)
            ->assertJsonPath('data.provider', 'dev_mode');
    }

    private function createBookableOccurrence(
        ?\Illuminate\Support\Carbon $startsAt = null,
        ?\Illuminate\Support\Carbon $endsAt = null,
    ): ThemedEventOccurrence {
        $themedEvent = ThemedEvent::create([
            'slug' => 'payment-test',
            'title' => 'Payment Test Themed Event',
            'day_of_week' => 2,
            'start_time' => '18:00:00',
            'end_time' => '19:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 1500,
            'capacity' => 10,
            'is_active' => true,
        ]);

        return ThemedEventOccurrence::create([
            'themed_event_id' => $themedEvent->id,
            'starts_at' => $startsAt ?? now()->addDays(2),
            'ends_at' => $endsAt ?? now()->addDays(2)->addHour(),
            'seats_total' => 10,
            'seats_booked' => 0,
            'status' => 'scheduled',
        ]);
    }
}
