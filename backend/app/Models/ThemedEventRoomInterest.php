<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ThemedEventRoomInterest extends Model
{
    protected $table = 'themed_event_room_interests';

    protected $fillable = ['themed_event_occurrence_id', 'actor_id', 'target_id'];

    public function occurrence(): BelongsTo
    {
        return $this->belongsTo(ThemedEventOccurrence::class, 'themed_event_occurrence_id');
    }
}
