<?php

namespace App\Http\Controllers;

use App\Models\GamesEdition;
use App\Models\User;
use App\ScoreUp\CompetitionAccess;
use App\ScoreUp\FixtureSchedule;
use App\ScoreUp\MatchResults;
use App\ScoreUp\TournamentGenerator;
use App\ScoreUp\TournamentProgress;
use App\ScoreUp\TournamentRead;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

class TournamentController extends Controller
{
    public function __construct(
        private readonly CompetitionAccess $access,
        private readonly TournamentRead $read,
        private readonly TournamentProgress $progress,
    ) {}

    public function staffIndex(Request $request): Response
    {
        $user = $this->user($request);
        $admin = $user->role === 'admin';
        abort_unless($admin || $user->role === 'sports_technician', 403);
        $competitions = ($admin ? $this->access->competitions() : $this->access->technicianCompetitions($user))
            ->selectSub(DB::table('matches')->whereColumn('matches.competition_id', 'competitions.id')->selectRaw('COUNT(*)'), 'fixture_count')
            ->selectSub(DB::table('match_results as r')->join('matches as m', 'm.id', '=', 'r.match_id')
                ->whereColumn('m.competition_id', 'competitions.id')->where('r.result_status', 'pending_validation')->selectRaw('COUNT(*)'), 'pending_count')
            ->orderBy('sports.name')->orderBy('competitions.name')->get();

        return Inertia::render('tournament/staff-index', [
            'competitions' => $competitions,
            'isAdmin' => $admin,
            'title' => match (true) {
                $request->routeIs('admin.results') => 'Result Validation',
                $request->routeIs('admin.standings') => 'Competition Standings',
                $admin => 'Matches',
                default => 'Assigned Matches',
            },
        ]);
    }

    public function staff(Request $request, string $competition): Response
    {
        $user = $this->user($request);
        $event = $this->access->lookup($competition);
        $this->access->authorize($user, $event, 'view');
        $isAdmin = $user->role === 'admin';
        $canSchedule = $this->access->allowed($user, $event, 'schedule');
        $fixtures = $this->read->fixtures($competition);

        return Inertia::render('tournament/manage', [
            'competition' => $event,
            'isAdmin' => $isAdmin,
            'canSubmit' => $this->access->allowed($user, $event, 'submit'),
            'canSchedule' => $canSchedule,
            'participants' => DB::table('competition_participants as p')->join('teams as t', 't.id', '=', 'p.team_id')
                ->where('p.competition_id', $competition)->orderBy('p.seed_number')->get(['p.id', 'p.seed_number', 'p.group_code', 't.name']),
            'availableTeams' => $isAdmin && $fixtures->isEmpty()
                ? DB::table('teams')->where('games_edition_id', $event->games_edition_id)->where('status', 'active')
                    ->whereNotExists(fn (Builder $query) => $query->selectRaw('1')->from('competition_participants as p')
                        ->whereColumn('p.team_id', 'teams.id')->where('p.competition_id', $competition))
                    ->orderBy('name')->get(['id', 'name'])
                : [],
            'venues' => $canSchedule ? DB::table('venues')->where('games_edition_id', $event->games_edition_id)->orderBy('name')->get(['id', 'name']) : [],
            'fixtures' => $fixtures,
            'standings' => (object) $this->progress->standings($competition),
            'placements' => $this->read->placements($competition),
            'history' => $isAdmin ? $this->history($competition) : [],
        ]);
    }

    public function generate(string $competition, TournamentGenerator $generator): RedirectResponse
    {
        $generator->generate($this->access->lookup($competition));

        return back();
    }

    public function schedule(Request $request, string $competition, string $match, FixtureSchedule $schedule): RedirectResponse
    {
        $data = $request->validate([
            'venue_id' => ['required', 'uuid'],
            'scheduled_start' => ['required', 'date_format:Y-m-d\TH:i'],
            'scheduled_end' => ['required', 'date_format:Y-m-d\TH:i', 'after:scheduled_start'],
            'schedule_status' => ['required', Rule::in(['draft', 'confirmed', 'postponed', 'cancelled'])],
            'is_published' => ['required', 'boolean'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $schedule->save($this->user($request), $this->access->lookup($competition), $match, $data);

        return back();
    }

    public function submit(Request $request, string $competition, string $match, MatchResults $results): RedirectResponse
    {
        $results->submit($this->user($request), $this->access->lookup($competition), $match, $request->validate($this->scoreRules()));

        return back();
    }

    public function review(Request $request, string $competition, string $match, string $result, MatchResults $results): RedirectResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in(['approve', 'reject'])],
            'reason' => ['nullable', 'required_if:decision,reject', 'string', 'max:2000'],
        ]);

        $results->review($this->user($request), $this->access->lookup($competition), $match, $result,
            $data['decision'] === 'approve', $data['reason'] ?? null);

        return back();
    }

    public function correct(Request $request, string $competition, string $match, string $result, MatchResults $results): RedirectResponse
    {
        $data = $request->validate([...$this->scoreRules(), 'reason' => ['required', 'string', 'max:2000']]);
        $results->correct($this->user($request), $this->access->lookup($competition), $match, $result, $data);

        return back();
    }

    public function tieBreak(Request $request, string $competition, string $group, MatchResults $results): RedirectResponse
    {
        $data = $request->validate(['order' => ['required', 'array', 'size:3'], 'order.*' => ['required', 'uuid', 'distinct']]);
        $results->resolveTie($this->access->lookup($competition), $group, array_values($data['order']));

        return back();
    }

    public function medals(Request $request): Response
    {
        $editions = GamesEdition::query()->orderByDesc('year')->get(['id', 'name', 'year']);
        $requestedEdition = $request->string('edition')->value();
        $edition = $requestedEdition !== '' ? $editions->firstWhere('id', $requestedEdition) : $this->activeEdition();
        $edition ??= $requestedEdition === '' ? $editions->first() : null;
        $rows = $edition !== null ? $this->read->medalStandings($edition->id)->map(fn (stdClass $row) => [
            'id' => $row->id, 'name' => $row->name, 'code' => $row->code,
            'gold' => (int) $row->gold, 'silver' => (int) $row->silver, 'bronze' => (int) $row->bronze,
            'total' => (int) $row->total,
            'logo' => $row->logo_path ? Storage::disk('public')->url($row->logo_path) : null,
        ]) : [];
        $awards = $edition !== null ? $this->read->medals($edition->id)->orderBy('c.name')->orderBy('p.position')
            ->get(['c.name as competition', 's.name as sport', 't.name as team', 'p.position']) : [];

        return Inertia::render('tournament/admin-medals', [
            'edition' => $edition?->only(['id', 'name', 'year']), 'editions' => $editions, 'rows' => $rows, 'awards' => $awards,
        ]);
    }

    private function activeEdition(): ?GamesEdition
    {
        return GamesEdition::query()->where('is_active', true)->where('is_public', true)->first();
    }

    /** @return Collection<int, stdClass> */
    private function history(string $competition): Collection
    {
        return DB::table('match_results as r')->join('matches as m', 'm.id', '=', 'r.match_id')
            ->leftJoin('users as submitter', 'submitter.id', '=', 'r.submitted_by')
            ->leftJoin('users as reviewer', 'reviewer.id', '=', 'r.reviewed_by')
            ->where('m.competition_id', $competition)->orderByDesc('r.submitted_at')
            ->get(['r.id', 'r.home_score', 'r.away_score', 'r.result_status', 'r.notes', 'r.review_reason', 'r.submitted_at',
                'm.match_code', 'submitter.name as submitter', 'reviewer.name as reviewer']);
    }

    /** @return array<string, list<string>> */
    private function scoreRules(): array
    {
        return [
            'home_score' => ['required', 'integer', 'between:0,99999'],
            'away_score' => ['required', 'integer', 'between:0,99999'],
            'winner_participant_id' => ['nullable', 'uuid'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    private function user(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        return $user;
    }
}
