<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserProfile extends Model
{
    protected $fillable = [
        'user_id',
        'avatar_path',
        'avatar_review_status',
        'headline',
        'bio',
        'birth_date',
        'gender',
        'appearance',
        'education',
        'personality',
        'skills',
        'completion_percent',
    ];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
            'appearance' => 'array',
            'education' => 'array',
            'personality' => 'array',
            'skills' => 'array',
            'completion_percent' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
