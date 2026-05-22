<?php

namespace App\Services;

use App\Models\Salon;
use App\Models\SalonOccurrence;
use Carbon\Carbon;

class SalonOccurrenceService
{
    public function generateForSalon(Salon $salon, int $weeksAhead = 8): int
    {
        $created = 0;
        $tz = $salon->timezone;
        $now = Carbon::now($tz);

        for ($w = 0; $w < $weeksAhead; $w++) {
            $date = $now->copy()->addWeeks($w)->startOfWeek(Carbon::SUNDAY);
            $date->addDays($salon->day_of_week);

            if ($date->lt($now->copy()->startOfDay())) {
                continue;
            }

            $startsAt = Carbon::parse(
                $date->format('Y-m-d').' '.$salon->start_time,
                $tz
            )->utc();

            if ($startsAt->isPast()) {
                continue;
            }

            $endsAt = Carbon::parse(
                $date->format('Y-m-d').' '.$salon->end_time,
                $tz
            )->utc();

            $exists = SalonOccurrence::query()
                ->where('salon_id', $salon->id)
                ->where('starts_at', $startsAt)
                ->exists();

            if ($exists) {
                continue;
            }

            SalonOccurrence::create([
                'salon_id' => $salon->id,
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'seats_total' => $salon->capacity,
                'seats_booked' => 0,
                'status' => 'scheduled',
            ]);
            $created++;
        }

        return $created;
    }

    public function syncAllActive(int $weeksAhead = 8): int
    {
        $total = 0;
        Salon::query()->where('is_active', true)->each(function (Salon $salon) use ($weeksAhead, &$total): void {
            $total += $this->generateForSalon($salon, $weeksAhead);
        });

        return $total;
    }
}
