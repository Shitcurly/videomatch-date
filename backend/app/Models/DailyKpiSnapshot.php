<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DailyKpiSnapshot extends Model
{
    protected $fillable = [
        'snapshot_date',
        'new_users',
        'active_users',
        'matches_created',
        'messages_sent',
        'revenue_cents',
        'open_reports',
        'reports_created',
    ];

    protected function casts(): array
    {
        return [
            'snapshot_date' => 'date',
            'new_users' => 'integer',
            'active_users' => 'integer',
            'matches_created' => 'integer',
            'messages_sent' => 'integer',
            'revenue_cents' => 'integer',
            'open_reports' => 'integer',
            'reports_created' => 'integer',
        ];
    }
}
