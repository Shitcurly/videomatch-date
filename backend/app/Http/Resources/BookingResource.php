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
        $themedEvent = $occurrence?->themedEvent;

        return [
            'id' => $this->id,
            'status' => $this->status,
            'amount_cents' => $this->amount_cents,
            'amount_formatted' => '$'.number_format($this->amount_cents / 100, 2),
            'currency' => $this->currency,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'card_brand' => $this->card_brand,
            'card_last4' => $this->card_last4,
            'card_exp_month' => $this->card_exp_month,
            'card_exp_year' => $this->card_exp_year,
            'card_display' => $this->card_last4
                ? trim(ucfirst((string) $this->card_brand)).' •••• '.$this->card_last4
                : null,
            'themed_event' => $themedEvent ? new ThemedEventResource($themedEvent) : null,
            'occurrence' => $occurrence ? new ThemedEventOccurrenceResource($occurrence) : null,
        ];
    }
}
