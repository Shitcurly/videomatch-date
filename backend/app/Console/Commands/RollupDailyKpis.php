<?php

namespace App\Console\Commands;

use App\Services\DailyKpiRollupService;
use Carbon\Carbon;
use Illuminate\Console\Command;

class RollupDailyKpis extends Command
{
    protected $signature = 'admin:rollup-kpis {date? : YYYY-MM-DD, defaults to yesterday}';

    protected $description = 'Roll up daily KPI snapshots for the admin dashboard';

    public function handle(DailyKpiRollupService $rollup): int
    {
        $dateArg = $this->argument('date');
        $date = $dateArg
            ? Carbon::parse($dateArg)->startOfDay()
            : now()->subDay()->startOfDay();

        $snapshot = $rollup->rollupForDate($date);

        $this->info("KPI snapshot saved for {$snapshot->snapshot_date->toDateString()}.");

        return self::SUCCESS;
    }
}
