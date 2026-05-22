<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Timezone extends Model
{
    protected $fillable = ['iana', 'label', 'offset', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }
}
