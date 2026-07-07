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
        'seeking_genders',
        'pref_age_min',
        'pref_age_max',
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
            'seeking_genders' => 'array',
            'pref_age_min' => 'integer',
            'pref_age_max' => 'integer',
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

    /** Current age in whole years, or null if no birth date on file. */
    public function age(): ?int
    {
        return $this->birth_date?->age;
    }
}
