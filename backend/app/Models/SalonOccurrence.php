<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SalonOccurrence extends Model
{
    protected $fillable = [
        'salon_id',
        'starts_at',
        'ends_at',
        'seats_total',
        'seats_booked',
        'status',
        'meeting_url',
        'video_provider',
        'video_room_name',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'seats_total' => 'integer',
            'seats_booked' => 'integer',
        ];
    }

    public function salon(): BelongsTo
    {
        return $this->belongsTo(Salon::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function seatsAvailable(): int
    {
        return max(0, $this->seats_total - $this->seats_booked);
    }

    public function isBookable(): bool
    {
        return $this->status === 'scheduled'
            && $this->starts_at->isFuture()
            && $this->seatsAvailable() > 0;
    }
}
