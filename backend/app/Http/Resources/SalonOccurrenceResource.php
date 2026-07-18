<?php

namespace App\Http\Resources;

use App\Models\SalonOccurrence;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SalonOccurrence */
class SalonOccurrenceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $tz = $this->salon->timezone;

        return [
            'id' => $this->id,
            'salon_id' => $this->salon_id,
            'starts_at' => $this->starts_at->toIso8601String(),
            'ends_at' => $this->ends_at->toIso8601String(),
            'starts_at_label' => $this->starts_at->timezone($tz)->format('l, M j · g:i A'),
            'seats_total' => $this->seats_total,
            'seats_available' => $this->seatsAvailable(),
            'status' => $this->status,
            'room_phase' => $this->roomPhase(),
            'is_bookable' => $this->isBookable(),
            'meeting_url' => $this->meeting_url,
            'price_cents' => $this->salon->price_cents,
            'price_formatted' => '$'.number_format($this->salon->price_cents / 100, 2),
        ];
    }
}
