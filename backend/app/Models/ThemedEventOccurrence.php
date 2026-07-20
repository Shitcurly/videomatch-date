<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ThemedEventOccurrence extends Model
{
    protected $table = 'themed_event_occurrences';

    protected $fillable = [
        'themed_event_id',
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

    public function themedEvent(): BelongsTo
    {
        return $this->belongsTo(ThemedEvent::class);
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
        // Seats can be reserved right up until the event ends, so a member can
        // still join a session that is already live (in its lobby or in
        // progress) — only a finished event stops accepting reservations.
        return $this->status === 'scheduled'
            && $this->ends_at->isFuture()
            && $this->seatsAvailable() > 0;
    }

    /**
     * Runtime lifecycle phase derived from the clock:
     *   lobby — more than 15 minutes before it starts
     *   live  — between starts_at and ends_at
     *   ended — after ends_at
     */
    public function roomPhase(): string
    {
        $now = now();

        if ($now->lt($this->starts_at->copy()->subMinutes(15))) {
            return 'lobby';
        }

        if ($now->between($this->starts_at, $this->ends_at)) {
            return 'live';
        }

        return 'ended';
    }
}
