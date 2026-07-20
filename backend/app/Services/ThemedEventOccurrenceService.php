<?php

namespace App\Services;

use App\Models\ThemedEvent;
use App\Models\ThemedEventOccurrence;
use Carbon\Carbon;

class ThemedEventOccurrenceService
{
    public function generateForThemedEvent(ThemedEvent $themedEvent, int $weeksAhead = 8): int
    {
        $created = 0;
        $tz = $themedEvent->timezone;
        $now = Carbon::now($tz);

        for ($w = 0; $w < $weeksAhead; $w++) {
            $date = $now->copy()->addWeeks($w)->startOfWeek(Carbon::SUNDAY);
            $date->addDays($themedEvent->day_of_week);

            if ($date->lt($now->copy()->startOfDay())) {
                continue;
            }

            $startsAt = Carbon::parse(
                $date->format('Y-m-d').' '.$themedEvent->start_time,
                $tz
            )->utc();

            if ($startsAt->isPast()) {
                continue;
            }

            $endsAt = Carbon::parse(
                $date->format('Y-m-d').' '.$themedEvent->end_time,
                $tz
            )->utc();

            $exists = ThemedEventOccurrence::query()
                ->where('themed_event_id', $themedEvent->id)
                ->where('starts_at', $startsAt)
                ->exists();

            if ($exists) {
                continue;
            }

            ThemedEventOccurrence::create([
                'themed_event_id' => $themedEvent->id,
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'seats_total' => $themedEvent->capacity,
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
        ThemedEvent::query()->where('is_active', true)->each(function (ThemedEvent $themedEvent) use ($weeksAhead, &$total): void {
            $total += $this->generateForThemedEvent($themedEvent, $weeksAhead);
        });

        return $total;
    }
}
