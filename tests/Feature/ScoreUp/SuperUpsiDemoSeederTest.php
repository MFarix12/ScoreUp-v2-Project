<?php

use App\Models\GamesEdition;
use App\ScoreUp\TournamentProgress;
use App\ScoreUp\TournamentRead;
use Database\Seeders\SuperUpsiGamesDemoSeeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

test('the SuperUPSI demo is repeatable and publishes only eligible outcomes', function (): void {
    $this->travelTo(Carbon::parse('2026-12-18 16:22:00', 'Asia/Kuala_Lumpur'));
    $this->seed(SuperUpsiGamesDemoSeeder::class);

    $edition = GamesEdition::query()->sole();
    expect($edition->name)->toBe('SuperUPSI Games 2026')
        ->and($edition->is_active && $edition->is_public)->toBeTrue()
        ->and($edition->start_date)->toBe('2026-12-16')
        ->and($edition->end_date)->toBe('2026-12-22');

    $tables = ['games_editions', 'teams', 'sports', 'venues', 'competitions', 'matches', 'match_schedules', 'match_results', 'competition_placements', 'technician_assignments', 'users'];
    $counts = collect($tables)->mapWithKeys(fn (string $table): array => [$table => DB::table($table)->count()]);
    expect($counts['teams'])->toBe(6)
        ->and($counts['sports'])->toBe(10)
        ->and($counts['competitions'])->toBe(10)
        ->and($counts['technician_assignments'])->toBe(10)
        ->and($counts['matches'])->toBe(76)
        ->and($counts['match_schedules'])->toBe(76);
    $this->seed(SuperUpsiGamesDemoSeeder::class);
    expect(collect($tables)->mapWithKeys(fn (string $table): array => [$table => DB::table($table)->count()])->all())->toBe($counts->all());

    $football = DB::table('competitions')->where('code', 'FB')->sole();
    $read = app(TournamentRead::class);
    $footballResults = $read->fixtures($football->id, true)->where('result_status', 'official')->values();
    expect($footballResults)->not->toBeEmpty()
        ->and($footballResults->contains(fn ($fixture): bool => $fixture->stage === 'group' && $fixture->home_score === $fixture->away_score))->toBeTrue()
        ->and($read->fixtures($football->id)->where('result_status', 'pending_validation'))->not->toBeEmpty();

    $standings = app(TournamentProgress::class)->standings($football->id, true);
    expect(array_keys($standings))->toBe(['A', 'B'])
        ->and(collect($standings)->flatten(1)->sum('played'))->toBe($footballResults->where('stage', 'group')->count() * 2);

    $completed = DB::table('competitions')->where('status', 'completed')->count();
    $medals = $read->medalStandings($edition->id);
    expect($completed)->toBeGreaterThan(0)
        ->and((int) $medals->sum('total'))->toBe($completed * 3);

    $nearest = $read->publicFixtures($edition->id)->where('schedule_status', 'confirmed')
        ->whereNull('result_status')->where('scheduled_start', '>=', now()->toDateTimeString())
        ->sortBy([['scheduled_start', 'asc'], ['id', 'asc']])->take(3)->values();
    $this->get('/')->assertInertia(fn (Assert $page) => $page
        ->where('edition.name', 'SuperUPSI Games 2026')->has('upcoming', 3)
        ->where('upcoming.0.id', $nearest[0]->id)->where('upcoming.1.id', $nearest[1]->id)->where('upcoming.2.id', $nearest[2]->id)
        ->where('upcoming.0.competition_id', $nearest[0]->competition_id)
        ->whereType('upcoming.0.category', 'string')->whereType('upcoming.0.venue', 'string')
        ->has('recentResults', 4));
    $this->get('/schedule?competition='.$football->id)->assertInertia(fn (Assert $page) => $page->has('fixtures', 10));
    $this->get('/results?competition='.$football->id)->assertInertia(fn (Assert $page) => $page->has('fixtures', $footballResults->count()));
    $this->get('/standings?competition='.$football->id)->assertInertia(fn (Assert $page) => $page->has('standings.A', 3)->has('standings.B', 3));
    $this->get('/leaderboard')->assertInertia(fn (Assert $page) => $page->has('rows', $medals->count()));

    $running = $read->publicFixtures($edition->id)->where('competition_id', $football->id)->firstWhere('match_code', 'GA-3');
    $this->get('/matches?competition='.$football->id)->assertInertia(fn (Assert $page) => $page
        ->component('public/matches')->where('filters.day', '2026-12-18'));
    $this->get('/matches?'.http_build_query([
        'edition' => $edition->id, 'sport' => $football->sport_id, 'competition' => $football->id,
        'team' => $running->home_team_id, 'day' => '2026-12-18', 'status' => 'ongoing',
    ]))->assertInertia(fn (Assert $page) => $page
        ->has('fixtures', 1)->where('fixtures.0.match_code', 'GA-3')->where('fixtures.0.display_status', 'ongoing')
        ->where('fixtures.0.home_score', null)->missing('fixtures.0.schedule_reason'));
    $this->get('/matches?tab=bracket&competition='.$football->id)->assertInertia(fn (Assert $page) => $page
        ->where('tab', 'bracket')->where('lastRound', 2)->has('fixtures', 4));
    $this->get('/leaderboard?tab=standings&competition='.$football->id)->assertInertia(fn (Assert $page) => $page
        ->component('public/leaderboard')->where('tab', 'standings')->has('standings.A', 3)
        ->whereType('standings.A.0.form', 'array'));
    $privateEdition = GamesEdition::query()->create([
        'name' => 'Private edition', 'year' => 2025, 'start_date' => '2025-12-16',
        'end_date' => '2025-12-22', 'status' => 'archived', 'is_public' => false,
    ]);
    $this->get('/matches?edition='.$privateEdition->id)->assertInertia(fn (Assert $page) => $page
        ->has('editions', 1)->where('edition', null)->has('fixtures', 0));
    $this->travelTo(Carbon::parse('2026-12-18 18:00:00', 'Asia/Kuala_Lumpur'));
    $this->get('/matches?competition='.$football->id.'&day=2026-12-18&status=pending')
        ->assertInertia(fn (Assert $page) => $page->where('fixtures.0.match_code', 'GA-3')
            ->where('fixtures.0.display_status', 'pending')->where('fixtures.0.home_score', null));
    foreach (['postponed', 'cancelled'] as $status) {
        DB::table('match_schedules')->where('match_id', $running->id)->where('is_current', true)
            ->update(['schedule_status' => $status, 'reason' => 'Internal operational note']);
        $this->get('/matches?competition='.$football->id.'&day=all&status='.$status)
            ->assertInertia(fn (Assert $page) => $page->has('fixtures', 1)->where('fixtures.0.display_status', $status)
                ->missing('fixtures.0.schedule_reason'));
    }

    $fixtures = DB::table('match_schedules as s')->join('matches as m', 'm.id', '=', 's.match_id')
        ->join('technician_assignments as a', 'a.competition_id', '=', 'm.competition_id')
        ->leftJoin('competition_participants as h', 'h.id', '=', 'm.home_participant_id')
        ->leftJoin('competition_participants as away', 'away.id', '=', 'm.away_participant_id')
        ->where('s.is_current', true)->orderBy('s.scheduled_start')
        ->get(['s.venue_id', 's.scheduled_start', 's.scheduled_end', 'a.user_id', 'h.team_id as home_team', 'away.team_id as away_team']);
    $lastEnd = [];
    foreach ($fixtures as $fixture) {
        $resources = ['venue:'.$fixture->venue_id, 'staff:'.$fixture->user_id];
        foreach (array_filter([$fixture->home_team, $fixture->away_team]) as $team) {
            $resources[] = 'team:'.$team;
        }
        foreach ($resources as $resource) {
            if (isset($lastEnd[$resource])) {
                expect(strcmp($fixture->scheduled_start, $lastEnd[$resource]))->toBeGreaterThanOrEqual(0);
            }
            $lastEnd[$resource] = $fixture->scheduled_end;
        }
    }
});

test('the demo seeder preserves an unrelated active edition', function (): void {
    $edition = GamesEdition::query()->create([
        'name' => 'Existing edition', 'year' => 2026, 'start_date' => '2026-10-01', 'end_date' => '2026-10-07',
        'status' => 'active', 'is_active' => true, 'is_public' => false,
    ]);

    expect(fn () => $this->seed(SuperUpsiGamesDemoSeeder::class))->toThrow(LogicException::class, 'preserve the existing edition');
    expect($edition->refresh()->is_active)->toBeTrue()
        ->and(GamesEdition::query()->count())->toBe(1)
        ->and(DB::table('teams')->count())->toBe(0);
});
