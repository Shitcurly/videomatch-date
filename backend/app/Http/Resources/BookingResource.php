<?php

namespace App\Http\Resources;

use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Booking */
class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $occurrence = $this->occurrence;
        $salon = $occurrence?->salon;

        return [
            'id' => $this->id,
            'status' => $this->status,
            'amount_cents' => $this->amount_cents,
            'amount_formatted' => '$'.number_format($this->amount_cents / 100, 2),
            'currency' => $this->currency,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'salon' => $salon ? new SalonResource($salon) : null,
            'occurrence' => $occurrence ? new SalonOccurrenceResource($occurrence) : null,
        ];
    }
}
