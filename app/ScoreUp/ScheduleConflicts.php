<?php

namespace App\ScoreUp;

use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;

class ScheduleConflicts
{
    public function validate(stdClass $competition, stdClass $match, string $venue, CarbonImmutable $start, CarbonImmutable $end): void
    {
        $window = DB::table('venue_availability')->where('venue_id', $venue)->where('available_date', $start->toDateString());
        $blocked = (clone $window)->whereIn('availability_status', ['unavailable', 'maintenance', 'reserved'])
            ->where('start_time', '<', $end->toTimeString())->where('end_time', '>', $start->toTimeString())->exists();
        $available = (clone $window)->where('availability_status', 'available');
        if ($blocked || ((clone $available)->exists() && ! $available
            ->where('start_time', '<=', $start->toTimeString())->where('end_time', '>=', $end->toTimeString())->exists())) {
            throw ValidationException::withMessages(['venue_id' => 'The venue is unavailable during that time.']);
        }

        $otherSchedules = DB::table('match_schedules as s')->join('matches as m', 'm.id', '=', 's.match_id')
            ->where('s.is_current', true)->whereIn('s.schedule_status', ['draft', 'confirmed'])->where('m.id', '<>', $match->id);
        if ((clone $otherSchedules)->where('s.venue_id', $venue)->where('s.scheduled_start', '<', $end->utc())
            ->where('s.scheduled_end', '>', $start->utc())->exists()) {
            throw ValidationException::withMessages(['venue_id' => 'The venue is already booked during that time.']);
        }

        $teams = DB::table('competition_participants')->whereIn('id', array_filter([$match->home_participant_id, $match->away_participant_id]))
            ->pluck('team_id');
        if ($teams->isEmpty()) {
            return;
        }

        $related = $otherSchedules->leftJoin('competition_participants as h', 'h.id', '=', 'm.home_participant_id')
            ->leftJoin('competition_participants as a', 'a.id', '=', 'm.away_participant_id')
            ->where(fn (Builder $query) => $query->whereIn('h.team_id', $teams)->orWhereIn('a.team_id', $teams));
        $minimum = (int) $competition->minimum_rest_minutes;
        $earliest = $start->subMinutes($minimum)->utc();
        $latest = $end->addMinutes($minimum)->utc();

        $conflict = (clone $related)->where('s.scheduled_start', '<', $latest)->where('s.scheduled_end', '>', $earliest)->exists();
        $backToBack = ! $competition->allow_back_to_back && (clone $related)
            ->where(fn (Builder $query) => $query->where('s.scheduled_end', $start->utc())->orWhere('s.scheduled_start', $end->utc()))->exists();
        $sameDay = ! $competition->allow_same_day_multiple_matches && $related
            ->where('s.scheduled_start', '>=', $start->startOfDay()->utc())->where('s.scheduled_start', '<', $start->addDay()->startOfDay()->utc())
            ->exists();

        if ($conflict || $backToBack || $sameDay) {
            throw ValidationException::withMessages(['scheduled_start' => 'A team has an overlapping fixture or would violate the competition rest rules.']);
        }
    }
}
