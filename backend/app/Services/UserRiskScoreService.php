<?php

namespace App\Services;

use App\Models\SafetyReport;
use App\Models\User;
use App\Models\UserBlock;

class UserRiskScoreService
{
    /**
     * @return array{score: int, band: string, signals: string[]}
     */
    public function assess(User $user): array
    {
        $reportsReceived = SafetyReport::query()->where('reported_id', $user->id)->count();
        $openReports = SafetyReport::query()
            ->where('reported_id', $user->id)
            ->where('status', 'open')
            ->count();
        $reportsFiled = SafetyReport::query()->where('reporter_id', $user->id)->count();
        $blocksReceived = UserBlock::query()->where('blocked_id', $user->id)->count();

        $score = 0;
        $signals = [];

        $score += min(35, $reportsReceived * 8);
        if ($reportsReceived > 0) {
            $signals[] = "{$reportsReceived} report(s) received";
        }

        $score += min(25, $openReports * 12);
        if ($openReports > 0) {
            $signals[] = "{$openReports} open report(s)";
        }

        $score += min(15, $blocksReceived * 4);
        if ($blocksReceived > 0) {
            $signals[] = "{$blocksReceived} block(s) received";
        }

        if ($reportsFiled >= 5) {
            $score += 10;
            $signals[] = 'High report filing volume';
        }

        $status = $user->status ?? 'active';
        $statusPoints = match ($status) {
            'banned' => 40,
            'suspended' => 25,
            'shadowbanned' => 15,
            default => 0,
        };
        $score += $statusPoints;
        if ($statusPoints > 0) {
            $signals[] = "Account status: {$status}";
        }

        $score = min(100, $score);

        return [
            'score' => $score,
            'band' => $this->bandFor($score),
            'signals' => $signals,
        ];
    }

    private function bandFor(int $score): string
    {
        return match (true) {
            $score >= 75 => 'critical',
            $score >= 50 => 'high',
            $score >= 25 => 'medium',
            default => 'low',
        };
    }
}
