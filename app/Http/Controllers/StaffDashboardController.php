<?php

namespace App\Http\Controllers;

use App\Models\GamesEdition;
use App\Models\User;
use App\ScoreUp\CompetitionAccess;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StaffDashboardController extends Controller
{
    public function __construct(private readonly CompetitionAccess $access) {}

    public function show(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $admin = $user->role === 'admin';
        $edition = $admin ? GamesEdition::query()->where('is_active', true)->first([
            'id', 'name', 'year', 'start_date', 'end_date', 'is_public',
        ]) : null;
        $competitions = $admin ? $this->access->competitions()
            ->when($edition, fn (Builder $query, GamesEdition $current) => $query->where('sports.games_edition_id', $current->id))
            : $this->access->technicianCompetitions($user);
        $matches = DB::table('matches')->whereIn('competition_id', (clone $competitions)->select('competitions.id'));
        $scheduled = DB::table('match_schedules')->where('is_current', true)->where('schedule_status', 'confirmed')
            ->where('scheduled_start', '>=', now())->whereIn('match_id', (clone $matches)->select('id'));
        $results = DB::table('match_results')->whereIn('match_id', (clone $matches)->select('id'))
            ->when(! $admin, fn (Builder $query) => $query->where('submitted_by', $user->id));

        return Inertia::render('dashboard', [
            'isAdmin' => $admin, 'edition' => $edition, 'staffName' => $user->name,
            'summary' => [
                'competitions' => $competitions->count(),
                'fixtures' => $matches->count(),
                'upcoming' => $scheduled->count(),
                'pending' => (clone $results)->where('result_status', 'pending_validation')->count(),
                'official' => $results->where('result_status', 'official')->count(),
                'assignments' => $admin ? 0 : DB::table('technician_assignments')->where('user_id', $user->id)->count(),
            ],
        ]);
    }

    public function technicianHistory(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->role === 'sports_technician', 403);

        $results = DB::table('match_results as r')->join('matches as m', 'm.id', '=', 'r.match_id')
            ->join('competitions as c', 'c.id', '=', 'm.competition_id')
            ->join('sports as s', 's.id', '=', 'c.sport_id')
            ->join('competition_participants as hp', 'hp.id', '=', 'r.home_participant_id')
            ->join('competition_participants as ap', 'ap.id', '=', 'r.away_participant_id')
            ->join('teams as h', 'h.id', '=', 'hp.team_id')
            ->join('teams as a', 'a.id', '=', 'ap.team_id')
            ->where('r.submitted_by', $user->id)
            ->orderByDesc('r.submitted_at')->orderBy('r.id')
            ->get(['r.id', 'r.home_score', 'r.away_score', 'r.result_status', 'r.notes', 'r.review_reason',
                'r.submitted_at', 'm.match_code', 'c.name as competition', 's.name as sport', 'h.name as home', 'a.name as away']);

        return Inertia::render('tournament/technician-history', ['results' => $results]);
    }
}
