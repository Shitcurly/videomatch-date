<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Booking extends Model
{
    protected $fillable = [
        'user_id',
        'themed_event_occurrence_id',
        'status',
        'amount_cents',
        'currency',
        'stripe_checkout_session_id',
        'stripe_payment_intent_id',
        'card_brand',
        'card_last4',
        'card_exp_month',
        'card_exp_year',
        'paid_at',
        'reminder_10m_sent_at',
    ];

    protected function casts(): array
    {
        return [
            'amount_cents' => 'integer',
            'paid_at' => 'datetime',
            'reminder_10m_sent_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function occurrence(): BelongsTo
    {
        return $this->belongsTo(ThemedEventOccurrence::class, 'themed_event_occurrence_id');
    }
}
