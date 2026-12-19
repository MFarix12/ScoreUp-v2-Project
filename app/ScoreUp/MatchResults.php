<?php

namespace App\ScoreUp;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use stdClass;

class MatchResults
{
    public function __construct(
        private readonly CompetitionAccess $access,
        private readonly TournamentProgress $progress,
    ) {}

    /** @param array<string, mixed> $scores */
    public function submit(User $user, stdClass $competition, string $match, array $scores): void
    {
        DB::transaction(function () use ($user, $competition, $match, $scores): void {
            $competition = $this->access->lock($competition);
            $this->access->authorize($user, $competition, 'submit');
            $fixture = $this->fixture($competition, $match);

            if (DB::table('match_results')->where('match_id', $match)->whereNotNull('active_slot')->exists()) {
                throw ValidationException::withMessages(['result' => 'This fixture already has an active result.']);
            }

            DB::table('match_results')->insert([
                ...$this->scores($fixture, $scores),
                'id' => (string) Str::uuid(), 'match_id' => $match,
                'result_status' => 'pending_validation', 'submitted_by' => $user->id, 'submitted_at' => now(),
            ]);
        }, attempts: 3);
    }

    public function review(User $user, stdClass $competition, string $match, string $result, bool $approve, ?string $reason): void
    {
        DB::transaction(function () use ($user, $competition, $match, $result, $approve, $reason): void {
            $competition = $this->access->lock($competition);
            $fixture = $this->fixture($competition, $match);
            $pending = $this->result($fixture, $result, 'pending_validation');

            $now = now();
            DB::table('match_results')->where('id', $pending->id)->update([
                'result_status' => $approve ? 'official' : 'cancelled',
                'reviewed_by' => $user->id, 'reviewed_at' => $now,
                'official_at' => $approve ? $now : null, 'review_reason' => $reason,
            ]);

            if ($approve) {
                $this->progress->advance($competition);
            }
        }, attempts: 3);
    }

    /** @param array<string, mixed> $scores */
    public function correct(User $user, stdClass $competition, string $match, string $result, array $scores): void
    {
        DB::transaction(function () use ($user, $competition, $match, $result, $scores): void {
            $competition = $this->access->lock($competition);
            $fixture = $this->fixture($competition, $match);
            $previous = $this->result($fixture, $result, 'official');
            $attributes = $this->scores($fixture, $scores);
            $now = now();

            DB::table('match_results')->where('id', $previous->id)->update(['result_status' => 'superseded']);
            DB::table('match_results')->insert([
                ...$attributes,
                'id' => (string) Str::uuid(), 'match_id' => $match, 'result_status' => 'official',
                'submitted_by' => $user->id, 'submitted_at' => $now,
                'reviewed_by' => $user->id, 'reviewed_at' => $now, 'official_at' => $now,
                'supersedes_id' => $previous->id, 'review_reason' => $scores['reason'],
            ]);

            if ($fixture->group_code !== null && (
                (int) $previous->home_score !== $attributes['home_score'] ||
                (int) $previous->away_score !== $attributes['away_score']
            )) {
                DB::table('competition_participants')->where('competition_id', $competition->id)
                    ->where('group_code', $fixture->group_code)->update(['tie_break_order' => null]);
            }

            $this->progress->advance($competition);
        }, attempts: 3);
    }

    /** @param list<string> $order */
    public function resolveTie(stdClass $competition, string $group, array $order): void
    {
        DB::transaction(function () use ($competition, $group, $order): void {
            $competition = $this->access->lock($competition);
            $rows = $this->progress->standings($competition->id)[$group] ?? [];
            $actual = array_column($rows, 'id');

            if (count($actual) !== count($order) || array_diff($actual, $order) !== []
                || ! in_array(true, array_column($rows, 'tie_break_required'), true)) {
                throw ValidationException::withMessages(['order' => 'Choose every team in this group once. The group must have an unresolved official tie.']);
            }

            foreach ($order as $index => $participant) {
                DB::table('competition_participants')->where('id', $participant)->update(['tie_break_order' => $index + 1]);
            }

            $this->progress->advance($competition);
        }, attempts: 3);
    }

    public function fixture(stdClass $competition, string $id): stdClass
    {
        $fixture = DB::table('matches')->where('competition_id', $competition->id)->where('id', $id)->first();
        abort_if($fixture === null, 404);

        return $fixture;
    }

    private function result(stdClass $fixture, string $result, string $status): stdClass
    {
        $row = DB::table('match_results')->where('match_id', $fixture->id)->where('id', $result)->first();
        abort_if($row === null, 404);

        if ($row->result_status !== $status) {
            throw ValidationException::withMessages(['result' => 'The result status has changed. Refresh the page and check the latest result.']);
        }

        return $row;
    }

    /** @param array<string, mixed> $scores
     * @return array<string, mixed>
     */
    private function scores(stdClass $match, array $scores): array
    {
        if ($match->home_participant_id === null || $match->away_participant_id === null) {
            throw ValidationException::withMessages(['result' => 'Both teams must be determined before a result can be entered.']);
        }
        if (DB::table('match_schedules')->where('match_id', $match->id)->where('is_current', true)
            ->whereIn('schedule_status', ['cancelled', 'postponed'])->exists()) {
            throw ValidationException::withMessages(['result' => 'Confirm the fixture schedule before entering a result.']);
        }

        $home = (int) $scores['home_score'];
        $away = (int) $scores['away_score'];
        $winner = match (true) {
            $home > $away => $match->home_participant_id,
            $home < $away => $match->away_participant_id,
            $match->stage === 'group' => null,
            default => $scores['winner_participant_id'] ?? null,
        };

        if ($match->stage !== 'group' && ! in_array($winner, [$match->home_participant_id, $match->away_participant_id], true)) {
            throw ValidationException::withMessages(['winner_participant_id' => 'Select the advancing team for a tied knockout fixture.']);
        }

        return [
            'home_participant_id' => $match->home_participant_id, 'away_participant_id' => $match->away_participant_id,
            'home_score' => $home, 'away_score' => $away, 'winner_participant_id' => $winner, 'notes' => $scores['notes'] ?? null,
        ];
    }
}
