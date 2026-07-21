<?php

namespace App\Services;

use App\Models\ThemedEventOccurrence;
use Carbon\CarbonInterface;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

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
     * Create a private, token-gated Daily room for a 1:1 conversation.
     *
     * The room URL is safe to store and share in chat because Daily still
     * requires a server-issued meeting token before either participant joins.
     */
    public function createConversationRoom(
        string $roomName,
        CarbonInterface $expiresAt,
    ): ?array {
        if (! $this->isConfigured()) {
            return null;
        }

        try {
            $response = $this->postRoom($roomName, [
                'exp' => $expiresAt->timestamp,
                'max_participants' => 2,
                'enable_chat' => false,
                'enable_knocking' => false,
                'enable_screenshare' => false,
                'eject_at_room_exp' => true,
                'start_video_off' => false,
                'start_audio_off' => false,
            ]);
        } catch (Throwable $exception) {
            Log::error('Daily conversation room request failed.', [
                'room_name' => $roomName,
                'error' => $exception->getMessage(),
            ]);

            return null;
        }

        if (! $response->successful()) {
            Log::error('Daily conversation room creation failed.', [
                'room_name' => $roomName,
                'status' => $response->status(),
                'response' => $response->body(),
            ]);

            return null;
        }

        return $response->json();
    }

    public function deleteRoom(string $roomName): bool
    {
        if (! $this->isConfigured()) {
            return false;
        }

        try {
            $response = Http::withToken(config('daily.api_key'))
                ->timeout((int) config('daily.http_timeout_seconds', 5))
                ->delete('https://api.daily.co/v1/rooms/'.rawurlencode($roomName));
        } catch (Throwable $exception) {
            Log::error('Daily room deletion request failed.', [
                'room_name' => $roomName,
                'error' => $exception->getMessage(),
            ]);

            return false;
        }

        if ($response->successful() || $response->status() === 404) {
            return true;
        }

        Log::error('Daily room deletion failed.', [
            'room_name' => $roomName,
            'status' => $response->status(),
            'response' => $response->body(),
        ]);

        return false;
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
            ->timeout((int) config('daily.http_timeout_seconds', 5))
            ->post('https://api.daily.co/v1/rooms', [
                'name' => $roomName,
                'privacy' => 'private',
                'properties' => $properties,
            ]);
    }

    public function createMeetingToken(
        string $roomName,
        int $userId,
        string $userName,
        ?CarbonInterface $expiresAt = null,
        ?int $ttlMinutes = null,
    ): ?string {
        if (! $this->isConfigured()) {
            return null;
        }

        try {
            $response = Http::withToken(config('daily.api_key'))
                ->timeout((int) config('daily.http_timeout_seconds', 5))
                ->post('https://api.daily.co/v1/meeting-tokens', [
                    'properties' => [
                        'room_name' => $roomName,
                        'user_id' => substr(hash_hmac('sha256', (string) $userId, (string) config('app.key')), 0, 32),
                        'user_name' => mb_substr($userName, 0, 80),
                        'exp' => min(
                            now()->addMinutes($ttlMinutes ?? (int) config('daily.token_ttl_minutes', 180))->timestamp,
                            $expiresAt?->timestamp ?? PHP_INT_MAX,
                        ),
                        'eject_at_token_exp' => true,
                        'is_owner' => false,
                    ],
                ]);
        } catch (Throwable $exception) {
            Log::error('Daily meeting-token request failed.', [
                'room_name' => $roomName,
                'error' => $exception->getMessage(),
            ]);

            return null;
        }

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
