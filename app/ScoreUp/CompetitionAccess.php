<?php

namespace App\ScoreUp;

use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

class CompetitionAccess
{
    public function lookup(string $id): stdClass
    {
        $competition = $this->competitions()->where('competitions.id', $id)->first();
        abort_if($competition === null, 404);

        return $competition;
    }

    public function competitions(): Builder
    {
        return DB::table('competitions')
            ->join('sports', 'sports.id', '=', 'competitions.sport_id')
            ->select('competitions.*', 'sports.games_edition_id', 'sports.name as sport_name');
    }

    public function lock(stdClass $competition): stdClass
    {
        DB::table('games_editions')->where('id', $competition->games_edition_id)->lockForUpdate()->first();
        DB::table('competitions')->where('id', $competition->id)->lockForUpdate()->first();

        return $this->lookup($competition->id);
    }

    public function technicianCompetitions(User $user): Builder
    {
        return $this->competitions()->whereExists(fn (Builder $assignments) => $this->scopes($assignments, $user));
    }

    public function authorize(User $user, stdClass $competition, string $operation): void
    {
        abort_unless($this->allowed($user, $competition, $operation), 403);
    }

    public function allowed(User $user, stdClass $competition, string $operation): bool
    {
        if ($user->role === 'admin') {
            return true;
        }

        if ($user->role !== 'sports_technician') {
            return false;
        }

        $query = $this->competitions()->where('competitions.id', $competition->id)
            ->whereExists(function (Builder $assignments) use ($user, $operation): void {
                $this->scopes($assignments, $user);

                if ($operation === 'submit') {
                    $assignments->where('can_enter_results', true)->where('can_submit_results', true);
                }

                if ($operation === 'schedule') {
                    $assignments->where('can_manage_schedule', true);
                }
            });

        return $query->exists();
    }

    private function scopes(Builder $query, User $user): void
    {
        $query->selectRaw('1')->from('technician_assignments')
            ->where('technician_assignments.user_id', $user->id)
            ->whereColumn('technician_assignments.games_edition_id', 'sports.games_edition_id')
            ->where(fn (Builder $scope) => $scope->whereNull('technician_assignments.sport_id')
                ->orWhereColumn('technician_assignments.sport_id', 'sports.id'))
            ->where(fn (Builder $scope) => $scope->whereNull('technician_assignments.competition_id')
                ->orWhereColumn('technician_assignments.competition_id', 'competitions.id'));
    }
}
