<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['games_edition_id', 'name', 'short_name', 'code', 'description', 'status'])]
class Team extends Model
{
    use HasUuids;

    /** @return BelongsTo<GamesEdition, $this> */
    public function edition(): BelongsTo
    {
        return $this->belongsTo(GamesEdition::class, 'games_edition_id');
    }
}
