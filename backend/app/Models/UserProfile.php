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
        'main_photo_id',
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

    /** Canonical main photo. avatar_path mirrors this row's path. */
    public function mainPhoto(): BelongsTo
    {
        return $this->belongsTo(UserPhoto::class, 'main_photo_id');
    }

    /** Current age in whole years, or null if no birth date on file. */
    public function age(): ?int
    {
        return $this->birth_date?->age;
    }
}
