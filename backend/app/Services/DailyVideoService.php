<?php

namespace App\Services;

use App\Models\ThemedEventOccurrence;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class DailyVideoService
{
    public function isConfigured(): bool
    {
        return ! empty(config('daily.api_key'));
    }

    public function ensureRoomForOccurrence(ThemedEventOccurrence $occurrence): ?array
    {
        if ($occurrence->video_room_name && $occurrence->meeting_url) {
            return [
                'provider' => $occurrence->video_provider ?? 'daily',
                'room_name' => $occurrence->video_room_name,
                'url' => $occurrence->meeting_url,
            ];
        }

        if (! $this->isConfigured()) {
            return null;
        }

        $roomName = 'videomatch-themed-event-'.$occurrence->id.'-'.Str::lower(Str::random(6));

        $data = $this->createRoom($roomName, $occurrence);

        if (! $data) {
            return null;
        }

        $url = $data['url'] ?? null;

        $occurrence->update([
            'video_provider' => 'daily',
            'video_room_name' => $data['name'] ?? $roomName,
            'meeting_url' => $url,
        ]);

        return [
            'provider' => 'daily',
            'room_name' => $occurrence->video_room_name,
            'url' => $url,
        ];
    }

    /**
     * Create a Daily room, returning its JSON payload or null on failure.
     *
     * We prefer to cap the room at the themed event's capacity, but some Daily plans
     * reject an explicit `max_participants` above their tier limit (HTTP 400,
     * "cannot be set to that value with your current plan"). Since seat limits
     * are already enforced app-side via bookings, we transparently retry
     * without the cap in that case rather than failing the whole video feature.
     */
    private function createRoom(string $roomName, ThemedEventOccurrence $occurrence): ?array
    {
        $properties = [
            'exp' => $occurrence->ends_at->copy()->addHour()->timestamp,
            'enable_chat' => false,
            'start_video_off' => false,
            'start_audio_off' => false,
        ];

        $response = $this->postRoom($roomName, $properties + [
            'max_participants' => $occurrence->seats_total,
        ]);

        if (! $response->successful() && str_contains($response->body(), 'max_participants')) {
            Log::warning('Daily rejected max_participants; retrying without a seat cap.', [
                'occurrence_id' => $occurrence->id,
                'seats_total' => $occurrence->seats_total,
                'response' => $response->body(),
            ]);

            $response = $this->postRoom($roomName, $properties);
        }

        if (! $response->successful()) {
            Log::error('Daily room creation failed.', [
                'occurrence_id' => $occurrence->id,
                'status' => $response->status(),
                'response' => $response->body(),
            ]);

            return null;
        }

        return $response->json();
    }

    private function postRoom(string $roomName, array $properties): Response
    {
        return Http::withToken(config('daily.api_key'))
            ->post('https://api.daily.co/v1/rooms', [
                'name' => $roomName,
                'privacy' => 'private',
                'properties' => $properties,
            ]);
    }

    public function createMeetingToken(string $roomName, int $userId, string $userName): ?string
    {
        if (! $this->isConfigured()) {
            return null;
        }

        $response = Http::withToken(config('daily.api_key'))
            ->post('https://api.daily.co/v1/meeting-tokens', [
                'properties' => [
                    'room_name' => $roomName,
                    'user_id' => (string) $userId,
                    'user_name' => $userName,
                    'exp' => now()->addHours(3)->timestamp,
                ],
            ]);

        if (! $response->successful()) {
            Log::error('Daily meeting-token creation failed.', [
                'room_name' => $roomName,
                'status' => $response->status(),
                'response' => $response->body(),
            ]);

            return null;
        }

        return $response->json('token');
    }
}
