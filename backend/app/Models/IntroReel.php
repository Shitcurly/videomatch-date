<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IntroReel extends Model
{
    protected $fillable = [
        'user_id',
        'source',
        'file_path',
        'external_url',
        'thumbnail_path',
        'duration_seconds',
        'status',
        'status_message',
        'moderation_status',
    ];

    protected function casts(): array
    {
        return [
            'duration_seconds' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
