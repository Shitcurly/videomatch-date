<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\MatchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MessageAttachmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_send_an_image_attachment(): void
    {
        Storage::fake('public');

        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = app(MatchService::class)->createMatch($alice->id, $bob->id)->conversation;

        Sanctum::actingAs($alice);

        $response = $this->postJson("/api/v1/conversations/{$conversation->id}/attachments", [
            'file' => UploadedFile::fake()->image('photo.jpg', 600, 400),
            'caption' => 'Look at this',
        ])->assertCreated();

        $response->assertJsonPath('data.type', 'image');
        $response->assertJsonPath('data.body', 'Look at this');
        $this->assertNotNull($response->json('data.attachment.url'));

        $this->assertDatabaseHas('messages', [
            'conversation_id' => $conversation->id,
            'user_id' => $alice->id,
            'type' => 'image',
        ]);

        $path = \App\Models\Message::where('conversation_id', $conversation->id)->first()->attachment_path;
        Storage::disk('public')->assertExists($path);
    }

    public function test_non_image_files_are_rejected(): void
    {
        Storage::fake('public');

        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = app(MatchService::class)->createMatch($alice->id, $bob->id)->conversation;

        Sanctum::actingAs($alice);

        $this->postJson("/api/v1/conversations/{$conversation->id}/attachments", [
            'file' => UploadedFile::fake()->create('document.pdf', 200, 'application/pdf'),
        ])->assertStatus(422);
    }

    public function test_blocked_user_cannot_send_attachment(): void
    {
        Storage::fake('public');

        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $conversation = app(MatchService::class)->createMatch($alice->id, $bob->id)->conversation;

        Sanctum::actingAs($alice);
        $this->postJson('/api/v1/safety/block', ['user_id' => $bob->id])->assertOk();

        $this->postJson("/api/v1/conversations/{$conversation->id}/attachments", [
            'file' => UploadedFile::fake()->image('photo.jpg'),
        ])->assertStatus(403);
    }
}
