<?php

namespace App\ScoreUp;

use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use stdClass;

class TournamentRead
{
    /** @return Collection<int, stdClass> */
    public function fixtures(string $competition, bool $public = false): Collection
    {
        return $this->fixtureRows($this->fixtureQuery($public)
            ->where('m.competition_id', $competition)
            ->when($public, fn (Builder $query) => $query->where('s.is_published', true)));
    }

    /** @return Collection<int, stdClass> */
    public function publicFixtures(string $edition): Collection
    {
        return $this->fixtureRows($this->fixtureQuery(true)
            ->join('competitions as c', 'c.id', '=', 'm.competition_id')
            ->join('sports as sport', 'sport.id', '=', 'c.sport_id')
            ->where('sport.games_edition_id', $edition)
            ->where('s.is_published', true), [
                'hp.team_id as home_team_id', 'ap.team_id as away_team_id',
                'r.official_at',
            ]);
    }

    /**
     * @param  list<string>  $extra
     * @return Collection<int, stdClass>
     */
    private function fixtureRows(Builder $query, array $extra = []): Collection
    {
        return $query
            ->orderByRaw("CASE m.stage WHEN 'group' THEN 0 WHEN 'knockout' THEN 1 ELSE 2 END")
            ->orderBy('m.round_number')->orderBy('m.sequence_number')->orderBy('m.match_code')
            ->get([
                'm.*', 'ht.name as home_team', 'at.name as away_team', 'v.name as venue',
                'ht.code as home_code', 'at.code as away_code', 'ht.logo_path as home_logo', 'at.logo_path as away_logo',
                's.venue_id', 's.scheduled_start', 's.scheduled_end', 's.schedule_status', 's.is_published',
                's.reason as schedule_reason', 'r.id as result_id', 'r.home_score', 'r.away_score', 'r.result_status',
                'r.winner_participant_id',
                ...$extra,
            ])->map(function (stdClass $fixture): stdClass {
                $fixture->home_logo = $fixture->home_logo ? Storage::disk('public')->url($fixture->home_logo) : null;
                $fixture->away_logo = $fixture->away_logo ? Storage::disk('public')->url($fixture->away_logo) : null;

                return $fixture;
            });
    }

    /** @return Collection<int, stdClass> */
    public function homeFixtures(string $edition, bool $results): Collection
    {
        $query = $this->fixtureQuery(true)
            ->join('competitions as c', 'c.id', '=', 'm.competition_id')
            ->join('sports as sport', 'sport.id', '=', 'c.sport_id')
            ->where('sport.games_edition_id', $edition)->where('s.is_published', true);

        if ($results) {
            $query->whereNotNull('r.official_at')->orderByDesc('r.official_at');
        } else {
            $query->where('s.schedule_status', 'confirmed')->whereNull('r.result_status')
                ->where('s.scheduled_start', '>=', now())->orderBy('s.scheduled_start')->orderBy('m.id');
        }

        return $query->limit($results ? 4 : 3)->get([
            'm.id', 'm.match_code', 'm.home_participant_id', 'm.away_participant_id', 'sport.name as sport_name',
            'c.id as competition_id', 'c.category as competition_category',
            's.scheduled_start', 'v.name as venue', 'ht.name as home_team', 'ht.code as home_code', 'ht.logo_path as home_logo_path',
            'at.name as away_team', 'at.code as away_code', 'at.logo_path as away_logo_path',
            'r.home_score', 'r.away_score', 'r.winner_participant_id',
        ]);
    }

    private function fixtureQuery(bool $public): Builder
    {
        return DB::table('matches as m')
            ->leftJoin('competition_participants as hp', 'hp.id', '=', 'm.home_participant_id')
            ->leftJoin('competition_participants as ap', 'ap.id', '=', 'm.away_participant_id')
            ->leftJoin('teams as ht', 'ht.id', '=', 'hp.team_id')
            ->leftJoin('teams as at', 'at.id', '=', 'ap.team_id')
            ->leftJoin('match_schedules as s', fn (JoinClause $join) => $join
                ->on('s.match_id', '=', 'm.id')->where('s.is_current', true))
            ->leftJoin('venues as v', 'v.id', '=', 's.venue_id')
            ->leftJoin('match_results as r', fn (JoinClause $join) => $join
                ->on('r.match_id', '=', 'm.id')->whereIn('r.result_status', $public ? ['official'] : ['official', 'pending_validation']));
    }

    /** @return Collection<int, stdClass> */
    public function placements(string $competition): Collection
    {
        return DB::table('competition_placements as p')
            ->join('competition_participants as cp', 'cp.id', '=', 'p.competition_participant_id')
            ->join('teams as t', 't.id', '=', 'cp.team_id')
            ->where('p.competition_id', $competition)->orderBy('position')->get(['p.position', 't.name as team']);
    }

    /** @return Collection<int, stdClass> */
    public function publicPlacements(string $competition): Collection
    {
        return $this->unpublishedPlacements()->where('placement.competition_id', $competition)->exists()
            ? collect()
            : $this->placements($competition);
    }

    private function unpublishedPlacements(): Builder
    {
        return DB::table('competition_placements as placement')
            ->selectRaw('1')
            ->join('match_results as result', 'result.id', '=', 'placement.source_result_id')
            ->where(fn (Builder $source) => $source->where('result.result_status', '!=', 'official')
                ->orWhereNotExists(fn (Builder $schedule) => $schedule->selectRaw('1')
                    ->from('match_schedules as published')->whereColumn('published.match_id', 'result.match_id')
                    ->where('published.is_current', true)->where('published.is_published', true)));
    }

    public function medals(string $edition): Builder
    {
        return DB::table('competition_placements as p')
            ->join('competitions as c', 'c.id', '=', 'p.competition_id')
            ->join('sports as s', 's.id', '=', 'c.sport_id')
            ->join('competition_participants as cp', 'cp.id', '=', 'p.competition_participant_id')
            ->join('teams as t', 't.id', '=', 'cp.team_id')
            ->where('s.games_edition_id', $edition)->where('c.is_medal_event', true)
            ->where('c.status', 'completed')->whereIn('p.position', [1, 2, 3]);
    }

    /** @return Collection<int, stdClass> */
    public function medalStandings(string $edition, bool $public = false): Collection
    {
        return $this->medals($edition)
            ->when($public, fn (Builder $query) => $query->whereNotExists(
                $this->unpublishedPlacements()->whereColumn('placement.competition_id', 'c.id'),
            ))
            ->groupBy('t.id', 't.name', 't.code', 't.logo_path')
            ->select('t.id', 't.name', 't.code', 't.logo_path')
            ->selectRaw('SUM(CASE WHEN p.position = 1 THEN 1 ELSE 0 END) as gold')
            ->selectRaw('SUM(CASE WHEN p.position = 2 THEN 1 ELSE 0 END) as silver')
            ->selectRaw('SUM(CASE WHEN p.position = 3 THEN 1 ELSE 0 END) as bronze')
            ->selectRaw('COUNT(*) as total')
            ->orderByDesc('gold')->orderByDesc('silver')->orderByDesc('bronze')->orderBy('t.name')->get();
    }
}
