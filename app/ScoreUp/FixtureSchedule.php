<?php

namespace App\ScoreUp;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use stdClass;

class FixtureSchedule
{
    public function __construct(
        private readonly CompetitionAccess $access,
        private readonly MatchResults $results,
        private readonly TournamentProgress $progress,
        private readonly ScheduleConflicts $conflicts,
    ) {}

    /** @param array<string, mixed> $schedule */
    public function save(User $user, stdClass $competition, string $match, array $schedule): void
    {
        DB::transaction(function () use ($user, $competition, $match, $schedule): void {
            $competition = $this->access->lock($competition);
            $this->access->authorize($user, $competition, 'schedule');
            $fixture = $this->results->fixture($competition, $match);
            $venue = DB::table('venues')->where('games_edition_id', $competition->games_edition_id)->where('id', $schedule['venue_id'])->first();

            if ($venue === null) {
                throw ValidationException::withMessages(['venue_id' => 'Choose a venue in the same games edition.']);
            }

            $published = (bool) $schedule['is_published'];
            $current = DB::table('match_schedules')->where('match_id', $match)->where('is_current', true);
            if ($user->role !== 'admin' && ($published || (clone $current)->where('is_published', true)->exists())) {
                abort(403);
            }
            if ($published && $schedule['schedule_status'] === 'draft') {
                throw ValidationException::withMessages(['schedule_status' => 'A draft fixture cannot be published.']);
            }
            if (in_array($schedule['schedule_status'], ['postponed', 'cancelled'], true)
                && DB::table('match_results')->where('match_id', $match)->whereNotNull('active_slot')->exists()) {
                throw ValidationException::withMessages(['schedule_status' => 'A fixture with an active result cannot be cancelled or postponed.']);
            }

            $start = CarbonImmutable::parse($schedule['scheduled_start'], 'Asia/Kuala_Lumpur');
            $end = CarbonImmutable::parse($schedule['scheduled_end'], 'Asia/Kuala_Lumpur');
            if (! $start->isSameDay($end)) {
                throw ValidationException::withMessages(['scheduled_end' => 'Start and end times must be on the same day in Malaysia.']);
            }

            if (in_array($schedule['schedule_status'], ['draft', 'confirmed'], true)) {
                $this->conflicts->validate($competition, $fixture, $venue->id, $start, $end);
            }

            $current->update(['is_current' => false]);
            DB::table('match_schedules')->insert([
                'id' => (string) Str::uuid(), 'match_id' => $match, 'venue_id' => $venue->id,
                'scheduled_start' => $start->utc(), 'scheduled_end' => $end->utc(),
                'schedule_status' => $schedule['schedule_status'], 'is_current' => true, 'is_published' => $published,
                'published_at' => $published ? now() : null, 'created_at' => now(), 'created_by' => $user->id,
                'reason' => $schedule['reason'] ?? null,
            ]);
            $this->progress->refreshStatus($competition->id);
        }, attempts: 3);
    }
}
