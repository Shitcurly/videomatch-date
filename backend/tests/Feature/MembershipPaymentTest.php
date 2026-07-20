<?php

namespace Tests\Feature;

use App\Models\ThemedEvent;
use App\Models\ThemedEventOccurrence;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MembershipPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_dev_mode_membership_checkout_activates_tier(): void
    {
        config(['stripe.secret' => null]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/membership/checkout', ['tier' => 'member'])
            ->assertOk()
            ->assertJsonPath('dev_mode', true)
            ->assertJsonPath('data.tier', 'member')
            ->assertJsonPath('data.is_paid', true);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'membership_tier' => 'member',
        ]);
    }

    public function test_membership_show_returns_guest_by_default(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/membership')
            ->assertOk()
            ->assertJsonPath('data.tier', 'guest')
            ->assertJsonPath('data.is_paid', false)
            ->assertJsonCount(2, 'data.plans');
    }

    public function test_booking_receipt_email_sent_in_dev_mode(): void
    {
        Mail::fake();
        config(['stripe.secret' => null]);

        $user = User::factory()->create();
        $occurrence = $this->createBookableOccurrence();

        Sanctum::actingAs($user);

        $this->postJson('/api/v1/bookings/checkout', [
            'occurrence_id' => $occurrence->id,
        ])->assertOk();

        Mail::assertSent(\App\Mail\BookingReceiptMail::class);
    }

    private function createBookableOccurrence(): ThemedEventOccurrence
    {
        $themedEvent = ThemedEvent::create([
            'slug' => 'membership-test-themed-event',
            'title' => 'Membership Test Themed Event',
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
            'starts_at' => now()->addDays(2),
            'ends_at' => now()->addDays(2)->addHour(),
            'seats_total' => 10,
            'seats_booked' => 0,
            'status' => 'scheduled',
        ]);
    }
}
