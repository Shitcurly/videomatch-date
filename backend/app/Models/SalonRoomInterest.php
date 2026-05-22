<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalonRoomInterest extends Model
{
    protected $fillable = ['salon_occurrence_id', 'actor_id', 'target_id'];

    public function occurrence(): BelongsTo
    {
        return $this->belongsTo(SalonOccurrence::class, 'salon_occurrence_id');
    }
}
