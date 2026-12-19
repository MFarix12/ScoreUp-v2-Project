<?php

namespace App\ScoreUp;

use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;

class TournamentProgress
{
    public function __construct(private readonly ScheduleConflicts $conflicts) {}

    /** @return array<array-key, list<array<string, mixed>>> */
    public function standings(string $competitionId, bool $public = false): array
    {
        $official = $this->official($competitionId, $public);
        $participants = DB::table('competition_participants as p')
            ->join('teams as t', 't.id', '=', 'p.team_id')->where('p.competition_id', $competitionId)
            ->whereNotNull('p.group_code')->get(['p.*', 't.name as team_name'])->groupBy('group_code');
        $fixtures = DB::table('matches')->where('competition_id', $competitionId)
            ->where('stage', 'group')->get()->groupBy('group_code');

        return $participants->map(function (Collection $members, string $group) use ($fixtures, $official): array {
            $rows = [];
            foreach ($members as $member) {
                $rows[$member->id] = [
                    'id' => $member->id, 'team' => $member->team_name, 'seed' => (int) $member->seed_number,
                    'tie_order' => $member->tie_break_order, 'wins' => 0, 'draws' => 0, 'losses' => 0,
                    'played' => 0, 'goals_for' => 0, 'goals_against' => 0, 'goal_difference' => 0, 'points' => 0,
                ];
            }

            $groupFixtures = $fixtures->get($group, collect());
            $played = 0;
            foreach ($groupFixtures as $fixture) {
                $result = $official->get($fixture->id);
                if ($result !== null) {
                    $this->addScore($rows[$result->home_participant_id], (int) $result->home_score, (int) $result->away_score);
                    $this->addScore($rows[$result->away_participant_id], (int) $result->away_score, (int) $result->home_score);
                    $played++;
                }
            }

            $rows = array_values($rows);
            usort($rows, fn (array $a, array $b): int => $this->rank($b) <=> $this->rank($a)
                ?: ($a['tie_order'] ?? PHP_INT_MAX) <=> ($b['tie_order'] ?? PHP_INT_MAX)
                ?: $a['seed'] <=> $b['seed']);
            $complete = $groupFixtures->isNotEmpty() && $played === $groupFixtures->count();
            foreach ($rows as $index => $row) {
                $tied = array_filter($rows, fn (array $other): bool => $this->rank($row) === $this->rank($other));
                $unresolved = count($tied) > 1 && array_filter($tied, fn (array $other): bool => $other['tie_order'] === null) !== [];
                $rows[$index]['position'] = $index + 1;
                $rows[$index]['complete'] = $complete;
                $rows[$index]['tie_break_required'] = $complete && $unresolved;
            }

            $canQualify = $complete && ! $rows[0]['tie_break_required'] && ! $rows[1]['tie_break_required'];
            foreach ($rows as $index => $row) {
                $rows[$index]['is_qualified'] = $canQualify && $index < 2;
            }

            return $rows;
        })->all();
    }

    /** @param array<string, mixed> $row */
    private function addScore(array &$row, int $scored, int $conceded): void
    {
        $row['played']++;
        $row['goals_for'] += $scored;
        $row['goals_against'] += $conceded;
        $row['goal_difference'] += $scored - $conceded;
        $row['points'] += $scored > $conceded ? 3 : (int) ($scored === $conceded);
        $row[$scored > $conceded ? 'wins' : ($scored === $conceded ? 'draws' : 'losses')]++;
    }

    /** @param array<string, mixed> $row
     * @return list<int>
     */
    private function rank(array $row): array
    {
        return [$row['points'], $row['goal_difference'], $row['goals_for']];
    }

    /** @return Collection<string, stdClass> */
    private function official(string $competitionId, bool $public = false): Collection
    {
        return DB::table('match_results as r')->join('matches as m', 'm.id', '=', 'r.match_id')
            ->where('m.competition_id', $competitionId)->where('r.result_status', 'official')
            ->when($public, fn (Builder $query) => $query->whereExists(fn (Builder $schedule) => $schedule
                ->selectRaw('1')->from('match_schedules as s')->whereColumn('s.match_id', 'm.id')
                ->where('s.is_current', true)->where('s.is_published', true)))
            ->get(['r.*'])->keyBy('match_id');
    }

    public function advance(stdClass $competition): void
    {
        $official = $this->official($competition->id);
        $updated = [];
        $bracket = DB::table('matches')->where('competition_id', $competition->id)
            ->where('stage', 'knockout')->orderBy('round_number')->orderBy('sequence_number')->get()->groupBy('round_number');

        if ($competition->format === 'group_knockout') {
            $groups = $this->standings($competition->id);
            $a = $groups['A'] ?? [];
            $b = $groups['B'] ?? [];
            $ready = ($a[0]['is_qualified'] ?? false) && ($b[0]['is_qualified'] ?? false);
            $updated[] = $this->setParticipants($bracket[1][0], $ready ? $a[0]['id'] : null, $ready ? $b[1]['id'] : null);
            $updated[] = $this->setParticipants($bracket[1][1], $ready ? $b[0]['id'] : null, $ready ? $a[1]['id'] : null);
        }

        foreach ($bracket as $round => $matches) {
            if ($round === 1) {
                continue;
            }

            foreach ($matches as $index => $match) {
                $sources = $bracket[$round - 1];
                $updated[] = $this->setParticipants($match, $official->get($sources[$index * 2]->id)?->winner_participant_id,
                    $official->get($sources[$index * 2 + 1]->id)?->winner_participant_id);
            }
        }

        $final = $bracket->last()?->first();
        $bronze = DB::table('matches')->where('competition_id', $competition->id)->where('stage', 'third_place')->first();
        if ($bronze !== null) {
            $semifinals = $bracket[$bracket->count() - 1];
            $updated[] = $this->setParticipants($bronze, $this->loser($official->get($semifinals[0]->id)), $this->loser($official->get($semifinals[1]->id)));
        }

        foreach (array_filter($updated) as $fixture) {
            $this->validateAdvancedFixture($competition, $fixture);
        }

        DB::table('competition_placements')->where('competition_id', $competition->id)->delete();
        $finalResult = $final ? $official->get($final->id) : null;
        $bronzeResult = $bronze ? $official->get($bronze->id) : null;
        if ($finalResult !== null) {
            $this->placement($competition->id, 1, $finalResult->winner_participant_id, $finalResult->id);
            $this->placement($competition->id, 2, $this->loser($finalResult), $finalResult->id);
        }
        if ($bronzeResult !== null) {
            $this->placement($competition->id, 3, $bronzeResult->winner_participant_id, $bronzeResult->id);
        }

        $this->refreshStatus($competition->id);
    }

    private function setParticipants(stdClass $match, ?string $home, ?string $away): ?stdClass
    {
        if ($match->home_participant_id === $home && $match->away_participant_id === $away) {
            return null;
        }

        if (DB::table('match_results')->where('match_id', $match->id)->whereNotNull('active_slot')->exists()) {
            throw ValidationException::withMessages(['result' => 'A later fixture already has a submitted result. Review that result before changing its participants.']);
        }

        DB::table('matches')->where('id', $match->id)->update([
            'home_participant_id' => $home, 'away_participant_id' => $away,
        ]);
        $match->home_participant_id = $home;
        $match->away_participant_id = $away;

        return $match;
    }

    private function validateAdvancedFixture(stdClass $competition, stdClass $fixture): void
    {
        if ($fixture->home_participant_id === null && $fixture->away_participant_id === null) {
            return;
        }

        $schedule = DB::table('match_schedules')->where('match_id', $fixture->id)->where('is_current', true)
            ->whereIn('schedule_status', ['draft', 'confirmed'])->first();

        if ($schedule === null) {
            return;
        }

        try {
            $this->conflicts->validate(
                $competition, $fixture, $schedule->venue_id,
                CarbonImmutable::parse($schedule->scheduled_start, 'UTC')->setTimezone('Asia/Kuala_Lumpur'),
                CarbonImmutable::parse($schedule->scheduled_end, 'UTC')->setTimezone('Asia/Kuala_Lumpur'),
            );
        } catch (ValidationException $error) {
            $message = $error->validator->errors()->first();
            throw ValidationException::withMessages(['result' => "Reschedule {$fixture->match_code} before advancing these teams. {$message}"]);
        }
    }

    private function loser(?stdClass $result): ?string
    {
        if ($result === null || $result->winner_participant_id === null) {
            return null;
        }

        return $result->home_participant_id === $result->winner_participant_id
            ? $result->away_participant_id : $result->home_participant_id;
    }

    private function placement(string $competition, int $position, ?string $participant, string $result): void
    {
        if ($participant !== null) {
            DB::table('competition_placements')->insert([
                'competition_id' => $competition, 'position' => $position,
                'competition_participant_id' => $participant, 'source_result_id' => $result,
            ]);
        }
    }

    public function refreshStatus(string $competition): void
    {
        $matches = DB::table('matches')->where('competition_id', $competition);
        $count = $matches->count();
        $officialCount = $this->official($competition)->count();
        $published = DB::table('match_schedules as s')->join('matches as m', 'm.id', '=', 's.match_id')
            ->where('m.competition_id', $competition)->where('s.is_current', true)
            ->where('s.is_published', true)->where('s.schedule_status', 'confirmed')->exists();

        $status = match (true) {
            $count === 0 => 'draft',
            $officialCount === $count => 'completed',
            $officialCount > 0 => 'in_progress',
            $published => 'scheduled',
            default => 'setup',
        };

        DB::table('competitions')->where('id', $competition)->update(['status' => $status, 'updated_at' => now()]);
    }
}
