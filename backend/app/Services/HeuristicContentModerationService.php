<?php

namespace App\Services;

use App\Models\AiModerationFlag;
use App\Models\Message;

class HeuristicContentModerationService
{
    /** @var array<string, int> */
    private const SCAM_PATTERNS = [
        '/\b(bitcoin|crypto|usdt|wire transfer|gift card|cash ?app|venmo)\b/i' => 25,
        '/\b(telegram|whatsapp|signal)\s*(me|at|:)/i' => 20,
        '/\b(invest(ment)?|guaranteed returns?|send money)\b/i' => 20,
        '/https?:\/\//i' => 10,
    ];

    /** @var array<string, int> */
    private const TOXICITY_PATTERNS = [
        '/\b(kill yourself|kys|die\b)/i' => 35,
        '/\b(stupid|idiot|ugly)\b/i' => 10,
    ];

    public function scanMessage(Message $message): ?AiModerationFlag
    {
        if ($message->type !== 'text' || $message->isDeleted()) {
            return null;
        }

        $body = trim((string) $message->body);
        if ($body === '') {
            return null;
        }

        $signals = [];
        $score = 0;
        $flagType = 'spam';

        foreach (self::SCAM_PATTERNS as $pattern => $points) {
            if (preg_match($pattern, $body)) {
                $score += $points;
                $signals[] = 'scam_pattern';
                $flagType = 'scam';
            }
        }

        foreach (self::TOXICITY_PATTERNS as $pattern => $points) {
            if (preg_match($pattern, $body)) {
                $score += $points;
                $signals[] = 'toxicity_pattern';
                $flagType = 'toxicity';
            }
        }

        if (preg_match_all('/[A-Z]/', $body) > 20 && strlen($body) > 30) {
            $score += 15;
            $signals[] = 'excessive_caps';
        }

        if (substr_count(strtolower($body), 'http') >= 2) {
            $score += 15;
            $signals[] = 'multiple_links';
            $flagType = 'spam';
        }

        $score = min(100, $score);
        if ($score < 50) {
            return null;
        }

        return AiModerationFlag::create([
            'message_id' => $message->id,
            'user_id' => $message->user_id,
            'conversation_id' => $message->conversation_id,
            'flag_type' => $flagType,
            'score' => $score,
            'status' => 'open',
            'signals' => array_values(array_unique($signals)),
            'snippet' => \Illuminate\Support\Str::limit($body, 240),
        ]);
    }
}
