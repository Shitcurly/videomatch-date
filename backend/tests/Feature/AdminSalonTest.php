<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\Salon;
use App\Models\SalonOccurrence;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminSalonTest extends TestCase
{
    use RefreshDatabase;

    private AdminUser $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminSeeder::class);
        $this->admin = AdminUser::where('email', 'admin@videomatch.test')->firstOrFail();
    }

    public function test_admin_can_list_and_create_salon(): void
    {
        Salon::create([
            'slug' => 'test-salon',
            'title' => 'Test Salon',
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
            ->postJson('/api/v1/admin/salons', [
                'title' => 'New Weekly Salon',
                'day_of_week' => 4,
                'start_time' => '20:00',
                'end_time' => '21:00',
                'timezone' => 'America/New_York',
                'price_cents' => 2500,
                'capacity' => 30,
            ])
            ->assertCreated()
            ->assertJsonPath('data.title', 'New Weekly Salon');

        $this->assertDatabaseHas('salons', ['title' => 'New Weekly Salon']);
    }

    public function test_admin_can_view_salon_occurrences_and_update_room(): void
    {
        $salon = Salon::create([
            'slug' => 'room-salon',
            'title' => 'Room Salon',
            'day_of_week' => 1,
            'start_time' => '18:00:00',
            'end_time' => '19:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 1500,
            'capacity' => 24,
            'is_active' => true,
        ]);

        $occurrence = SalonOccurrence::create([
            'salon_id' => $salon->id,
            'starts_at' => now()->addDays(3),
            'ends_at' => now()->addDays(3)->addHour(),
            'seats_total' => 24,
            'seats_booked' => 2,
            'status' => 'scheduled',
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/v1/admin/salons/{$salon->id}")
            ->assertOk()
            ->assertJsonPath('data.occurrences.0.id', $occurrence->id)
            ->assertJsonStructure(['data' => ['occurrences' => [['room_phase', 'seats_available']]]]);

        $this->withToken($token)
            ->patchJson("/api/v1/admin/salon-occurrences/{$occurrence->id}", [
                'meeting_url' => 'https://meet.google.com/abc-defg-hij',
                'status' => 'cancelled',
            ])
            ->assertOk()
            ->assertJsonPath('data.meeting_url', 'https://meet.google.com/abc-defg-hij')
            ->assertJsonPath('data.status', 'cancelled');
    }

    public function test_support_role_can_view_but_not_create_salons(): void
    {
        $supportRole = \App\Models\AdminRole::where('slug', 'support')->firstOrFail();
        $support = AdminUser::create([
            'name' => 'Support',
            'email' => 'support-salon@test.com',
            'password' => 'password123',
            'is_active' => true,
        ]);
        $support->roles()->sync([$supportRole->id]);

        $token = $support->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/admin/salons')
            ->assertOk();

        $this->withToken($token)
            ->postJson('/api/v1/admin/salons', [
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

    public function test_static_api_key_can_manage_salons_but_not_refunds(): void
    {
        config(['videomatch.admin_api_key' => 'test-admin-key']);

        // Documented use: salon automation is permitted.
        $this->withHeaders(['X-Admin-Key' => 'test-admin-key'])
            ->postJson('/api/v1/admin/salons', [
                'title' => 'Key Salon',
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

    public function test_admin_can_delete_salon(): void
    {
        $salon = Salon::create([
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

        $occurrence = SalonOccurrence::create([
            'salon_id' => $salon->id,
            'starts_at' => now()->addDays(3),
            'ends_at' => now()->addDays(3)->addHour(),
            'seats_total' => 24,
            'seats_booked' => 0,
            'status' => 'scheduled',
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->deleteJson("/api/v1/admin/salons/{$salon->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Salon deleted.');

        $this->assertDatabaseMissing('salons', ['id' => $salon->id]);
        $this->assertDatabaseMissing('salon_occurrences', ['id' => $occurrence->id]);
    }

    public function test_admin_can_upload_and_remove_salon_image(): void
    {
        \Illuminate\Support\Facades\Storage::fake('public');

        $salon = Salon::create([
            'slug' => 'image-salon',
            'title' => 'Image Salon',
            'day_of_week' => 3,
            'start_time' => '18:00:00',
            'end_time' => '19:00:00',
            'timezone' => 'America/New_York',
            'price_cents' => 1500,
            'capacity' => 24,
            'is_active' => true,
        ]);

        $token = $this->admin->createToken('test')->plainTextToken;
        $file = \Illuminate\Http\UploadedFile::fake()->image('salon-cover.jpg', 1200, 800);

        $this->withToken($token)
            ->post("/api/v1/admin/salons/{$salon->id}/image", [
                'image' => $file,
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Representative image updated.')
            ->assertJsonStructure(['data' => ['image_url']]);

        $salon->refresh();
        $this->assertNotNull($salon->image_path);
        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($salon->image_path);

        $this->withToken($token)
            ->deleteJson("/api/v1/admin/salons/{$salon->id}/image")
            ->assertOk()
            ->assertJsonPath('message', 'Representative image removed.')
            ->assertJsonPath('data.image_url', null);

        $this->assertNull($salon->fresh()->image_path);
    }
}
