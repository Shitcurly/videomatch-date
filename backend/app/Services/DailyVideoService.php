<?php

namespace App\Services;

use App\Models\SalonOccurrence;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class DailyVideoService
{
    public function isConfigured(): bool
    {
        return ! empty(config('daily.api_key'));
    }

    public function ensureRoomForOccurrence(SalonOccurrence $occurrence): ?array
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

        $roomName = 'videomatch-salon-'.$occurrence->id.'-'.Str::lower(Str::random(6));

        $response = Http::withToken(config('daily.api_key'))
            ->post('https://api.daily.co/v1/rooms', [
                'name' => $roomName,
                'privacy' => 'private',
                'properties' => [
                    'exp' => $occurrence->ends_at->copy()->addHour()->timestamp,
                    'max_participants' => $occurrence->seats_total,
                    'enable_chat' => false,
                    'start_video_off' => false,
                    'start_audio_off' => false,
                ],
            ]);

        if (! $response->successful()) {
            return null;
        }

        $data = $response->json();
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
            return null;
        }

        return $response->json('token');
    }
}
