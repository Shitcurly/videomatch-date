<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\ThemedEvent;
use App\Models\ThemedEventOccurrence;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminThemedEventTest extends TestCase
{
    use RefreshDatabase;

    private AdminUser $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
        $this->admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
    }

    public function test_admin_can_list_and_create_themed_event(): void
    {
        ThemedEvent::create([
            'slug' => 'test-themed-event',
            'title' => 'Test Themed Event',
            'day_of_week' => 2,
            'start_time' => '18:00:00',
            'end_time' => '19:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 2000,
            'capacity' => 20,
            'is_active' => true,
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/v1/admin/themed-events', [
                'title' => 'New Weekly Themed Event',
                'day_of_week' => 4,
                'start_time' => '20:00',
                'end_time' => '21:00',
                'timezone' => 'America/New_York',
                'price_cents' => 2500,
                'capacity' => 30,
            ])
            ->assertCreated()
            ->assertJsonPath('data.title', 'New Weekly Themed Event');

        $this->assertDatabaseHas('themed_events', ['title' => 'New Weekly Themed Event']);
    }

    public function test_admin_can_view_themed_event_occurrences_and_update_room(): void
    {
        $themedEvent = ThemedEvent::create([
            'slug' => 'room-themed-event',
            'title' => 'Room Themed Event',
            'day_of_week' => 1,
            'start_time' => '18:00:00',
            'end_time' => '19:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 1500,
            'capacity' => 24,
            'is_active' => true,
        ]);

        $occurrence = ThemedEventOccurrence::create([
            'themed_event_id' => $themedEvent->id,
            'starts_at' => now()->addDays(3),
            'ends_at' => now()->addDays(3)->addHour(),
            'seats_total' => 24,
            'seats_booked' => 2,
            'status' => 'scheduled',
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/v1/admin/themed-events/{$themedEvent->id}")
            ->assertOk()
            ->assertJsonPath('data.occurrences.0.id', $occurrence->id)
            ->assertJsonStructure(['data' => ['occurrences' => [['room_phase', 'seats_available']]]]);

        $this->withToken($token)
            ->patchJson("/api/v1/admin/themed-event-occurrences/{$occurrence->id}", [
                'meeting_url' => 'https://meet.google.com/abc-defg-hij',
                'status' => 'cancelled',
            ])
            ->assertOk()
            ->assertJsonPath('data.meeting_url', 'https://meet.google.com/abc-defg-hij')
            ->assertJsonPath('data.status', 'cancelled');
    }

    public function test_support_role_can_view_but_not_create_themed_events(): void
    {
        $supportRole = \App\Models\AdminRole::where('slug', 'support')->firstOrFail();
        $support = AdminUser::create([
            'name' => 'Support',
            'email' => 'support-themed-event@test.com',
            'password' => 'password123',
            'is_active' => true,
        ]);
        $support->roles()->sync([$supportRole->id]);

        $token = $support->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/themed-events')
            ->assertOk();

        $this->withToken($token)
            ->postJson('/api/v1/admin/themed-events', [
                'title' => 'Blocked',
                'day_of_week' => 1,
                'start_time' => '18:00',
                'end_time' => '19:00',
                'timezone' => 'America/New_York',
                'price_cents' => 1500,
                'capacity' => 10,
            ])
            ->assertForbidden();
    }

    public function test_static_api_key_can_manage_themed_events_but_not_refunds(): void
    {
        config(['videomatch.admin_api_key' => 'test-admin-key']);

        // Documented use: themed event automation is permitted.
        $this->withHeaders(['X-Admin-Key' => 'test-admin-key'])
            ->postJson('/api/v1/admin/themed-events', [
                'title' => 'Key Themed Event',
                'day_of_week' => 4,
                'start_time' => '20:00',
                'end_time' => '21:00',
                'timezone' => 'America/New_York',
                'price_cents' => 2500,
                'capacity' => 30,
            ])
            ->assertCreated();

        // Out of scope: the key must not reach billing/refund endpoints.
        $this->withHeaders(['X-Admin-Key' => 'test-admin-key'])
            ->getJson('/api/v1/admin/billing/payments')
            ->assertForbidden();
    }

    public function test_admin_can_delete_themed_event(): void
    {
        $themedEvent = ThemedEvent::create([
            'slug' => 'delete-me',
            'title' => 'Delete Me',
            'day_of_week' => 2,
            'start_time' => '18:00:00',
            'end_time' => '19:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 1500,
            'capacity' => 24,
            'is_active' => true,
        ]);

        $occurrence = ThemedEventOccurrence::create([
            'themed_event_id' => $themedEvent->id,
            'starts_at' => now()->addDays(3),
            'ends_at' => now()->addDays(3)->addHour(),
            'seats_total' => 24,
            'seats_booked' => 0,
            'status' => 'scheduled',
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->deleteJson("/api/v1/admin/themed-events/{$themedEvent->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Themed event deleted.');

        $this->assertDatabaseMissing('themed_events', ['id' => $themedEvent->id]);
        $this->assertDatabaseMissing('themed_event_occurrences', ['id' => $occurrence->id]);
    }

    public function test_admin_can_upload_and_remove_themed_event_image(): void
    {
        \Illuminate\Support\Facades\Storage::fake('public');

        $themedEvent = ThemedEvent::create([
            'slug' => 'image-themed-event',
            'title' => 'Image Themed Event',
            'day_of_week' => 3,
            'start_time' => '18:00:00',
            'end_time' => '19:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 1500,
            'capacity' => 24,
            'is_active' => true,
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;
        $file = \Illuminate\Http\UploadedFile::fake()->image('themed-event-cover.jpg', 1200, 800);

        $this->withToken($token)
            ->post("/api/v1/admin/themed-events/{$themedEvent->id}/image", [
                'image' => $file,
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Representative image updated.')
            ->assertJsonStructure(['data' => ['image_url']]);

        $themedEvent->refresh();
        $this->assertNotNull($themedEvent->image_path);
        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($themedEvent->image_path);

        $this->withToken($token)
            ->deleteJson("/api/v1/admin/themed-events/{$themedEvent->id}/image")
            ->assertOk()
            ->assertJsonPath('message', 'Representative image removed.')
            ->assertJsonPath('data.image_url', null);

        $this->assertNull($themedEvent->fresh()->image_path);
    }
}
