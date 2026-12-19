<?php

namespace App\Http\Controllers;

use App\Models\GamesEdition;
use App\Models\User;
use App\ScoreUp\CompetitionAccess;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

class CompetitionAdminController extends Controller
{
    public function __construct(private readonly CompetitionAccess $access) {}

    public function index(Request $request): Response
    {
        $section = match (true) {
            $request->routeIs('admin.sports.index') => 'sports',
            $request->routeIs('admin.venues.index') => 'venues',
            $request->routeIs('admin.participants.index') => 'participants',
            $request->routeIs('admin.tournaments.index') => 'tournaments',
            default => 'competitions',
        };

        return Inertia::render('admin/competitions', [
            'section' => $section,
            'competitions' => $this->access->competitions()->orderBy('sports.name')->orderBy('competitions.name')->get(),
            'editions' => GamesEdition::query()->orderByDesc('year')->get(['id', 'name', 'year']),
            'sports' => DB::table('sports')->orderBy('name')->get(),
            'venues' => DB::table('venues')->orderBy('name')->get(),
            'availability' => DB::table('venue_availability')->orderBy('available_date')->orderBy('start_time')->get(),
        ]);
    }

    public function sport(Request $request): RedirectResponse
    {
        $this->normalizeCode($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'games_edition_id' => ['required', 'uuid', 'exists:games_editions,id'],
            'code' => ['required', 'alpha_dash:ascii', 'max:32', Rule::unique('sports')->where('games_edition_id', $request->string('games_edition_id')->value())],
        ]);

        DB::table('sports')->insert(['id' => (string) Str::uuid(), ...$data]);

        return back();
    }

    public function venue(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'games_edition_id' => ['required', 'uuid', 'exists:games_editions,id'],
            'name' => ['required', 'string', 'max:255', Rule::unique('venues')->where('games_edition_id', $request->string('games_edition_id')->value())],
        ]);

        DB::table('venues')->insert(['id' => (string) Str::uuid(), ...$data]);

        return back();
    }

    public function availability(Request $request, string $venue): RedirectResponse
    {
        $data = $request->validate([
            'available_date' => ['required', 'date_format:Y-m-d'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'availability_status' => ['required', Rule::in(['available', 'unavailable', 'maintenance', 'reserved'])],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);
        $row = DB::table('venues')->where('id', $venue)->first();
        abort_if($row === null, 404);

        DB::transaction(function () use ($row, $venue, $data): void {
            DB::table('games_editions')->where('id', $row->games_edition_id)->lockForUpdate()->first();
            DB::table('venue_availability')->insert(['id' => (string) Str::uuid(), 'venue_id' => $venue, ...$data]);
        }, attempts: 3);

        return back();
    }

    public function removeAvailability(string $period): RedirectResponse
    {
        $row = DB::table('venue_availability as a')->join('venues as v', 'v.id', '=', 'a.venue_id')
            ->where('a.id', $period)->first(['v.games_edition_id']);
        abort_if($row === null, 404);

        DB::transaction(function () use ($row, $period): void {
            DB::table('games_editions')->where('id', $row->games_edition_id)->lockForUpdate()->first();
            DB::table('venue_availability')->where('id', $period)->delete();
        }, attempts: 3);

        return back();
    }

    public function store(Request $request): RedirectResponse
    {
        $this->normalizeCode($request);
        $data = $request->validate([
            ...$this->competitionRules(),
            'sport_id' => ['required', 'uuid', 'exists:sports,id'],
            'code' => ['required', 'alpha_dash:ascii', 'max:32', Rule::unique('competitions')->where('sport_id', $request->string('sport_id')->value())],
            'format' => ['required', Rule::in(['single_elimination', 'group_knockout'])],
            'has_third_place' => ['required', 'boolean'],
        ]);

        $id = (string) Str::uuid();
        DB::table('competitions')->insert(['id' => $id, ...$data, 'created_at' => now(), 'updated_at' => now()]);

        return to_route('competition.staff', $id);
    }

    public function update(Request $request, string $competition): RedirectResponse
    {
        $current = $this->access->lookup($competition);
        $data = $request->validate($this->competitionRules());

        DB::transaction(function () use ($current, $data): void {
            $this->access->lock($current);
            DB::table('competitions')->where('id', $current->id)->update([...$data, 'updated_at' => now()]);
        }, attempts: 3);

        return back();
    }

    public function addParticipant(Request $request, string $competition): RedirectResponse
    {
        $current = $this->access->lookup($competition);
        $data = $request->validate([
            'team_id' => ['required', 'uuid', Rule::exists('teams', 'id')->where(fn (Builder $team) => $team
                ->where('games_edition_id', $current->games_edition_id)->where('status', 'active'))],
            'seed_number' => ['required', 'integer', 'between:1,32'],
        ]);

        DB::transaction(function () use ($current, $data): void {
            $this->editableParticipants($current);
            $members = DB::table('competition_participants')->where('competition_id', $current->id);
            $team = DB::table('teams')->where('id', $data['team_id'])->lockForUpdate()->first();
            if ($team === null || $team->status !== 'active' || $team->games_edition_id !== $current->games_edition_id) {
                throw ValidationException::withMessages(['team_id' => 'Only active teams in the same edition can enter.']);
            }
            if ((clone $members)->where('team_id', $team->id)->exists()) {
                throw ValidationException::withMessages(['team_id' => 'This team is already registered.']);
            }
            if ($members->where('seed_number', $data['seed_number'])->exists()) {
                throw ValidationException::withMessages(['seed_number' => 'This seed is already in use.']);
            }

            DB::table('competition_participants')->insert([
                ...$data, 'id' => (string) Str::uuid(), 'competition_id' => $current->id,
            ]);
        }, attempts: 3);

        return back();
    }

    public function removeParticipant(string $competition, string $participant): RedirectResponse
    {
        $current = $this->access->lookup($competition);

        DB::transaction(function () use ($current, $participant): void {
            $this->editableParticipants($current);
            $deleted = DB::table('competition_participants')->where('competition_id', $current->id)->where('id', $participant)->delete();
            abort_if($deleted === 0, 404);
        }, attempts: 3);

        return back();
    }

    public function assignments(): Response
    {
        return Inertia::render('admin/assignments', [
            'technicians' => User::query()->where('role', 'sports_technician')->orderBy('name')->get(['id', 'name', 'email']),
            'editions' => GamesEdition::query()->orderByDesc('year')->get(['id', 'name', 'year']),
            'sports' => DB::table('sports')->orderBy('name')->get(),
            'competitions' => $this->access->competitions()->orderBy('competitions.name')->get(),
            'assignments' => DB::table('technician_assignments as a')->join('users as u', 'u.id', '=', 'a.user_id')
                ->join('games_editions as e', 'e.id', '=', 'a.games_edition_id')
                ->leftJoin('sports as s', 's.id', '=', 'a.sport_id')
                ->leftJoin('competitions as c', 'c.id', '=', 'a.competition_id')
                ->orderBy('u.name')->get(['a.*', 'u.name as technician', 'e.name as edition', 's.name as sport', 'c.name as competition']),
        ]);
    }

    public function assign(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')->where('role', 'sports_technician')],
            'games_edition_id' => ['required', 'uuid', 'exists:games_editions,id'],
            'sport_id' => ['nullable', 'uuid', Rule::exists('sports', 'id')->where('games_edition_id', $request->string('games_edition_id')->value())],
            'competition_id' => ['nullable', 'uuid', Rule::exists('competitions', 'id')->where('sport_id', $request->string('sport_id')->value())],
            'can_enter_results' => ['required', 'boolean'],
            'can_submit_results' => ['required', 'boolean'],
            'can_manage_schedule' => ['required', 'boolean'],
        ]);
        if ($request->boolean('can_submit_results') && ! $request->boolean('can_enter_results')) {
            throw ValidationException::withMessages(['can_submit_results' => 'Enable result entry before allowing submissions.']);
        }

        $now = now();
        DB::transaction(function () use ($data, $now): void {
            DB::table('games_editions')->where('id', $data['games_edition_id'])->lockForUpdate()->first();
            DB::table('technician_assignments')->upsert([
                ...$data,
                'id' => (string) Str::uuid(),
                'scope_id' => $data['competition_id'] ?? $data['sport_id'] ?? $data['games_edition_id'],
                'created_at' => $now, 'updated_at' => $now,
            ], ['user_id', 'scope_id'], ['can_enter_results', 'can_submit_results', 'can_manage_schedule', 'updated_at']);
        }, attempts: 3);

        return back();
    }

    public function revoke(string $assignment): RedirectResponse
    {
        $row = DB::table('technician_assignments')->where('id', $assignment)->first();
        abort_if($row === null, 404);

        DB::transaction(function () use ($row, $assignment): void {
            DB::table('games_editions')->where('id', $row->games_edition_id)->lockForUpdate()->first();
            DB::table('technician_assignments')->where('id', $assignment)->delete();
        }, attempts: 3);

        return back();
    }

    private function editableParticipants(stdClass $competition): void
    {
        $this->access->lock($competition);
        if (DB::table('matches')->where('competition_id', $competition->id)->exists()) {
            throw ValidationException::withMessages(['seed_number' => 'Participants and seeding are locked after fixtures are generated.']);
        }
    }

    /** @return array<string, list<string>> */
    private function competitionRules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:255'],
            'is_medal_event' => ['required', 'boolean'],
            'minimum_rest_minutes' => ['required', 'integer', 'between:0,1440'],
            'allow_back_to_back' => ['required', 'boolean'],
            'allow_same_day_multiple_matches' => ['required', 'boolean'],
        ];
    }

    private function normalizeCode(Request $request): void
    {
        if (is_string($request->input('code'))) {
            $request->merge(['code' => strtoupper($request->string('code')->trim()->value())]);
        }
    }
}
