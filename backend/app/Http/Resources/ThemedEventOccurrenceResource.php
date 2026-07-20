<?php

namespace App\Http\Resources;

use App\Models\ThemedEventOccurrence;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ThemedEventOccurrence */
class ThemedEventOccurrenceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $tz = $this->themedEvent->timezone;

        return [
            'id' => $this->id,
            'themed_event_id' => $this->themed_event_id,
            'starts_at' => $this->starts_at->toIso8601String(),
            'ends_at' => $this->ends_at->toIso8601String(),
            'starts_at_label' => $this->starts_at->timezone($tz)->format('l, M j · g:i A'),
            'seats_total' => $this->seats_total,
            'seats_available' => $this->seatsAvailable(),
            'status' => $this->status,
            'room_phase' => $this->roomPhase(),
            'is_bookable' => $this->isBookable(),
            'meeting_url' => $this->meeting_url,
            'price_cents' => $this->themedEvent->price_cents,
            'price_formatted' => '$'.number_format($this->themedEvent->price_cents / 100, 2),
        ];
    }
}
