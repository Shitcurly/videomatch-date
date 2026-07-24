<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ThemedEvent extends Model
{
    protected $table = 'themed_events';

    protected $fillable = [
        'slug',
        'title',
        'description',
        'category',
        'image_path',
        'day_of_week',
        'start_time',
        'end_time',
        'timezone',
        'state',
        'city',
        'postal_code',
        'price_cents',
        'capacity',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'day_of_week' => 'integer',
            'price_cents' => 'integer',
            'capacity' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function occurrences(): HasMany
    {
        return $this->hasMany(ThemedEventOccurrence::class);
    }
}
