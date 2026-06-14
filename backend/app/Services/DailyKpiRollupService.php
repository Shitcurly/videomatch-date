<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\DailyKpiSnapshot;
use App\Models\MatchModel;
use App\Models\Message;
use App\Models\SafetyReport;
use App\Models\User;
use App\Models\UserLoginEvent;
use Carbon\Carbon;

class DailyKpiRollupService
{
    public function rollupForDate(Carbon $date): DailyKpiSnapshot
    {
        $start = $date->copy()->startOfDay();
        $end = $date->copy()->endOfDay();

        $activeUsers = UserLoginEvent::query()
            ->whereBetween('logged_in_at', [$start, $end])
            ->distinct('user_id')
            ->count('user_id');

        return DailyKpiSnapshot::updateOrCreate(
            ['snapshot_date' => $date->toDateString()],
            [
                'new_users' => User::query()->whereBetween('created_at', [$start, $end])->count(),
                'active_users' => $activeUsers,
                'matches_created' => MatchModel::query()->whereBetween('created_at', [$start, $end])->count(),
                'messages_sent' => Message::query()->whereBetween('created_at', [$start, $end])->count(),
                'revenue_cents' => (int) Booking::query()
                    ->where('status', 'paid')
                    ->whereBetween('paid_at', [$start, $end])
                    ->sum('amount_cents'),
                'open_reports' => SafetyReport::query()
                    ->where('status', 'open')
                    ->where('created_at', '<=', $end)
                    ->count(),
                'reports_created' => SafetyReport::query()
                    ->whereBetween('created_at', [$start, $end])
                    ->count(),
            ],
        );
    }
}
