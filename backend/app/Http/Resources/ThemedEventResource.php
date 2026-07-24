<?php

namespace App\Http\Resources;

use App\Models\ThemedEvent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin ThemedEvent */
class ThemedEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'image_url' => $this->image_path
                ? Storage::disk('public')->url($this->image_path)
                : null,
            'schedule_label' => $this->scheduleLabel(),
            'day_of_week' => $this->day_of_week,
            'start_time' => substr((string) $this->start_time, 0, 5),
            'end_time' => substr((string) $this->end_time, 0, 5),
            'timezone' => $this->timezone,
            'state' => $this->state,
            'city' => $this->city,
            'postal_code' => $this->postal_code,
            'price_cents' => $this->price_cents,
            'price_formatted' => '$'.number_format($this->price_cents / 100, 2),
            'capacity' => $this->capacity,
            'is_active' => $this->is_active,
        ];
    }

    private function scheduleLabel(): string
    {
        $days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        $day = $days[$this->day_of_week] ?? 'Weekly';
        $start = substr((string) $this->start_time, 0, 5);
        $end = substr((string) $this->end_time, 0, 5);

        return "Every {$day} · {$start}–{$end}";
    }
}
