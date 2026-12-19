<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['games_edition_id', 'title', 'body', 'priority', 'is_published', 'published_at', 'starts_at', 'expires_at', 'created_by', 'updated_by'])]
class Announcement extends Model
{
    use HasUuids;

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
            'published_at' => 'datetime',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }
}
