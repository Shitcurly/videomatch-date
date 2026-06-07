<?php

namespace App\Services;

use Illuminate\Support\Str;
use InvalidArgumentException;

class GoogleMeetService
{
    /** @see https://support.google.com/meet/answer/10729709 */
    private const MEET_CODE_PATTERN = '/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i';

    /**
     * Normalize and validate a Google Meet URL.
     *
     * @return array{url: string, meeting_code: string}
     */
    public function parseMeetUrl(string $rawUrl): array
    {
        $url = trim($rawUrl);

        if (! filter_var($url, FILTER_VALIDATE_URL)) {
            throw new InvalidArgumentException('Invalid meeting URL.');
        }

        $parts = parse_url($url);
        $host = strtolower($parts['host'] ?? '');
        $scheme = strtolower($parts['scheme'] ?? '');

        if ($scheme !== 'https' || ! in_array($host, ['meet.google.com'], true)) {
            throw new InvalidArgumentException('Only https://meet.google.com links are allowed.');
        }

        $path = trim($parts['path'] ?? '', '/');
        $segments = array_values(array_filter(explode('/', $path)));

        if ($segments === []) {
            throw new InvalidArgumentException('Meeting code missing from URL.');
        }

        $code = match ($segments[0]) {
            'lookup' => $segments[1] ?? null,
            default => $segments[0],
        };

        if (! is_string($code) || ! preg_match(self::MEET_CODE_PATTERN, $code)) {
            throw new InvalidArgumentException('URL must contain a valid Google Meet code (abc-defg-hij).');
        }

        $code = strtolower($code);
        $normalizedUrl = "https://meet.google.com/{$code}";

        return [
            'url' => $normalizedUrl,
            'meeting_code' => $code,
        ];
    }

    /**
     * Build a Meet URL from a meeting code.
     */
    public function urlFromCode(string $code): array
    {
        return $this->parseMeetUrl('https://meet.google.com/'.trim($code));
    }

    /**
     * Optional Calendar API integration hook.
     * When GOOGLE_CALENDAR_ENABLED=true, extend this to call the Calendar API.
     */
    public function createViaCalendar(int $userId, string $title, ?int $durationMinutes = 60): ?array
    {
        if (! config('services.google.calendar_enabled')) {
            return null;
        }

        // Extension point: Google Calendar API event with conferenceData.createRequest.
        return null;
    }

    public function sanitizeMessageBody(string $body): string
    {
        $body = strip_tags($body);
        $body = Str::of($body)->squish()->toString();

        return Str::limit($body, 2000, '');
    }
}
