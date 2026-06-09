<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Salon;
use App\Models\SalonOccurrence;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MatchTest extends TestCase
{
    use RefreshDatabase;

    public function test_mutual_discover_interest_persists_match_record(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        Sanctum::actingAs($alice);
        $this->postJson("/api/v1/discover/{$bob->id}/action", ['action' => 'curious'])
            ->assertOk()
            ->assertJsonPath('match', null);

        Sanctum::actingAs($bob);
        $response = $this->postJson("/api/v1/discover/{$alice->id}/action", ['action' => 'curious'])
            ->assertOk()
            ->assertJsonPath('match.matched', true);

        $this->assertDatabaseHas('matches', [
            'user_one_id' => min($alice->id, $bob->id),
            'user_two_id' => max($alice->id, $bob->id),
            'source' => 'discover',
        ]);

        Sanctum::actingAs($alice);
        $this->getJson('/api/v1/matches')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.other_user.id', $bob->id);
    }

    public function test_mutual_salon_interest_persists_match_record(): void
    {
        $alice = User::factory()->create(['first_name' => 'Alice']);
        $bob = User::factory()->create(['first_name' => 'Bob']);

        $occurrence = $this->seedSalonOccurrenceWithBookings($alice, $bob);

        Sanctum::actingAs($alice);
        $this->postJson("/api/v1/salon-rooms/{$occurrence->id}/interest", [
            'target_id' => $bob->id,
        ])->assertOk()->assertJsonPath('mutual', false);

        Sanctum::actingAs($bob);
        $this->postJson("/api/v1/salon-rooms/{$occurrence->id}/interest", [
            'target_id' => $alice->id,
        ])
            ->assertOk()
            ->assertJsonPath('mutual', true)
            ->assertJsonPath('match.conversation_id', fn ($id) => $id !== null);

        $this->assertDatabaseHas('matches', [
            'user_one_id' => min($alice->id, $bob->id),
            'user_two_id' => max($alice->id, $bob->id),
            'source' => 'salon',
        ]);

        $this->assertDatabaseHas('salon_room_interests', [
            'salon_occurrence_id' => $occurrence->id,
            'actor_id' => $alice->id,
            'target_id' => $bob->id,
        ]);
        $this->assertDatabaseHas('salon_room_interests', [
            'salon_occurrence_id' => $occurrence->id,
            'actor_id' => $bob->id,
            'target_id' => $alice->id,
        ]);
    }

    private function seedSalonOccurrenceWithBookings(User $alice, User $bob): SalonOccurrence
    {
        $salon = Salon::create([
            'slug' => 'test-salon',
            'title' => 'Test Salon',
            'day_of_week' => 0,
            'start_time' => '19:00:00',
            'end_time' => '21:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 1500,
            'capacity' => 24,
            'is_active' => true,
        ]);

        $occurrence = SalonOccurrence::create([
            'salon_id' => $salon->id,
            'starts_at' => now()->subMinutes(10),
            'ends_at' => now()->addHours(2),
            'seats_total' => 24,
            'seats_booked' => 2,
            'status' => 'scheduled',
        ]);

        foreach ([$alice, $bob] as $user) {
            Booking::create([
                'user_id' => $user->id,
                'salon_occurrence_id' => $occurrence->id,
                'status' => 'paid',
                'amount_cents' => 1500,
                'currency' => 'usd',
                'paid_at' => now(),
            ]);
        }

        return $occurrence;
    }
}
