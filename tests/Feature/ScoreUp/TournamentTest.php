<?php

use App\Models\GamesEdition;
use App\Models\Team;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

function tournamentEdition(): GamesEdition
{
    return GamesEdition::query()->create([
        'name' => 'SuperUPSI Games', 'year' => 2026, 'start_date' => '2026-12-18',
        'end_date' => '2026-12-20', 'status' => 'active', 'is_active' => true, 'is_public' => true,
    ]);
}

/** @return array{User, GamesEdition, string, string, string} */
function createScoreUpCompetition(TestCase $test, string $format = 'single_elimination', bool $bronze = false, int $teams = 4): array
{
    $admin = User::factory()->create(['role' => 'admin']);
    $edition = tournamentEdition();
    $test->actingAs($admin)->post('/admin/sports', ['games_edition_id' => $edition->id, 'name' => 'Football', 'code' => 'fb'])
        ->assertSessionHasNoErrors();
    $test->post('/admin/venues', ['games_edition_id' => $edition->id, 'name' => 'Main field'])->assertSessionHasNoErrors();
    $sport = DB::table('sports')->sole();
    $venue = DB::table('venues')->sole();
    $test->post('/admin/competitions', [
        'sport_id' => $sport->id, 'name' => 'Open Cup', 'code' => 'cup', 'format' => $format,
        'has_third_place' => $bronze, 'is_medal_event' => true, 'minimum_rest_minutes' => 0,
        'allow_back_to_back' => true, 'allow_same_day_multiple_matches' => true,
    ])->assertSessionHasNoErrors();
    $competition = DB::table('competitions')->sole();

    foreach (range(1, $teams) as $index) {
        $team = Team::query()->create(['games_edition_id' => $edition->id, 'name' => 'Team '.$index, 'code' => 'T'.$index, 'status' => 'active']);
        $test->post('/admin/competitions/'.$competition->id.'/participants', ['team_id' => $team->id, 'seed_number' => $index])
            ->assertSessionHasNoErrors();
    }

    return [$admin, $edition, $sport->id, $venue->id, $competition->id];
}

function competitionFixture(string $competition, string $code): stdClass
{
    return DB::table('matches')->where('competition_id', $competition)->where('match_code', $code)->sole();
}

function submitScoreUpResult(TestCase $test, string $competition, stdClass $match, int $home, int $away, ?string $winner = null): stdClass
{
    $test->post("/competitions/{$competition}/fixtures/{$match->id}/results", [
        'home_score' => $home, 'away_score' => $away, 'winner_participant_id' => $winner,
    ])->assertSessionHasNoErrors();

    return DB::table('match_results')->where('match_id', $match->id)->where('result_status', 'pending_validation')->sole();
}

function reviewScoreUpResult(TestCase $test, string $competition, stdClass $result, string $decision = 'approve'): void
{
    $test->post("/admin/competitions/{$competition}/fixtures/{$result->match_id}/results/{$result->id}/review",
        ['decision' => $decision, 'reason' => $decision === 'reject' ? 'Please verify the score sheet.' : null])->assertSessionHasNoErrors();
}

/** @return array<string, mixed> */
function scoreUpSchedule(string $venue, string $start, string $end, bool $publish = true): array
{
    return [
        'venue_id' => $venue, 'scheduled_start' => '2026-12-18T'.$start, 'scheduled_end' => '2026-12-18T'.$end,
        'schedule_status' => $publish ? 'confirmed' : 'draft', 'is_published' => $publish,
    ];
}

test('a seeded knockout flows from technician submission through official progression and medals', function (): void {
    [$admin, , , $venue, $competition] = createScoreUpCompetition($this, bronze: true);
    $this->post("/admin/competitions/{$competition}/generate")->assertSessionHasNoErrors();
    $this->post("/admin/competitions/{$competition}/generate")->assertSessionHasErrors('generation');
    $semiOne = competitionFixture($competition, 'R1-M1');
    $semiTwo = competitionFixture($competition, 'R1-M2');
    $final = competitionFixture($competition, 'R2-M1');
    $bronze = competitionFixture($competition, 'BRONZE');

    $seeded = DB::table('competition_participants')->where('competition_id', $competition)->pluck('id', 'seed_number');
    expect([$semiOne->home_participant_id, $semiOne->away_participant_id, $semiTwo->home_participant_id, $semiTwo->away_participant_id])
        ->toBe([$seeded[1], $seeded[4], $seeded[2], $seeded[3]]);

    $this->put("/competitions/{$competition}/fixtures/{$semiOne->id}/schedule", scoreUpSchedule($venue, '09:00', '10:00'))
        ->assertSessionHasNoErrors();
    $this->get('/fixtures')->assertInertia(fn (Assert $page) => $page->component('public/matches')
        ->has('fixtures', 1)->where('fixtures.0.match_code', 'R1-M1'));
    $this->get('/bracket')->assertInertia(fn (Assert $page) => $page->has('fixtures', 1));

    $technician = User::factory()->create();
    $this->actingAs($technician)->get("/competitions/{$competition}/manage")->assertForbidden();
    $this->post("/competitions/{$competition}/fixtures/{$semiOne->id}/results", ['home_score' => 0, 'away_score' => 0])->assertForbidden();
    $event = DB::table('competitions')->find($competition);
    $edition = DB::table('sports')->find($event->sport_id)->games_edition_id;
    $assignment = [
        'user_id' => $technician->id, 'games_edition_id' => $edition, 'sport_id' => $event->sport_id, 'competition_id' => $competition,
        'can_enter_results' => true, 'can_submit_results' => false, 'can_manage_schedule' => false,
    ];
    $this->actingAs($admin)->post('/admin/technician-assignments', $assignment)->assertSessionHasNoErrors();
    $this->actingAs($technician)->get("/competitions/{$competition}/manage")->assertInertia(fn (Assert $page) => $page
        ->where('canSubmit', false)->where('isAdmin', false));
    $this->post("/competitions/{$competition}/fixtures/{$semiOne->id}/results", ['home_score' => 1, 'away_score' => 0])->assertForbidden();
    $this->actingAs($admin)->post('/admin/technician-assignments', [...$assignment, 'can_submit_results' => true])->assertSessionHasNoErrors();
    expect(DB::table('technician_assignments')->count())->toBe(1);
    $this->actingAs($technician)->get('/technician/matches')->assertInertia(fn (Assert $page) => $page
        ->has('competitions', 1)->where('competitions.0.id', $competition));

    $this->post("/competitions/{$competition}/fixtures/{$semiOne->id}/results", ['home_score' => 1, 'away_score' => 1])
        ->assertSessionHasErrors('winner_participant_id');
    $first = submitScoreUpResult($this, $competition, $semiOne, 1, 1, $seeded[1]);
    $this->get('/results')->assertInertia(fn (Assert $page) => $page->has('fixtures', 0));
    $this->post("/admin/competitions/{$competition}/fixtures/{$semiOne->id}/results/{$first->id}/review",
        ['decision' => 'approve'])->assertForbidden();
    $this->actingAs($admin);
    reviewScoreUpResult($this, $competition, $first);
    $this->get('/results')->assertInertia(fn (Assert $page) => $page->has('fixtures', 1)->where('fixtures.0.home_score', 1));

    $this->get('/')->assertInertia(fn (Assert $page) => $page->component('welcome')
        ->has('recentResults', 1)->where('recentResults.0.matches.match_code', 'R1-M1'));

    $rejected = submitScoreUpResult($this, $competition, $semiTwo, 0, 4);
    reviewScoreUpResult($this, $competition, $rejected, 'reject');
    expect(DB::table('match_results')->find($rejected->id)->result_status)->toBe('cancelled');
    reviewScoreUpResult($this, $competition, submitScoreUpResult($this, $competition, $semiTwo, 2, 0));
    $final = competitionFixture($competition, 'R2-M1');
    $bronze = competitionFixture($competition, 'BRONZE');
    expect([$final->home_participant_id, $final->away_participant_id, $bronze->home_participant_id, $bronze->away_participant_id])
        ->toBe([$seeded[1], $seeded[2], $seeded[4], $seeded[3]]);

    $title = submitScoreUpResult($this, $competition, $final, 3, 2);
    $this->post("/admin/competitions/{$competition}/fixtures/{$semiOne->id}/results/{$first->id}/correct", [
        'home_score' => 0, 'away_score' => 2, 'reason' => 'Updated score sheet.',
    ])->assertSessionHasErrors('result');
    expect(DB::table('match_results')->find($first->id)->result_status)->toBe('official');
    reviewScoreUpResult($this, $competition, $title);
    $this->get('/leaderboard')->assertInertia(fn (Assert $page) => $page->has('rows', 0));
    reviewScoreUpResult($this, $competition, submitScoreUpResult($this, $competition, $bronze, 0, 2));
    expect(DB::table('competitions')->find($competition)->status)->toBe('completed');
    $this->get('/leaderboard')->assertInertia(fn (Assert $page) => $page->has('rows', 0));
    $this->put("/competitions/{$competition}/fixtures/{$final->id}/schedule", scoreUpSchedule($venue, '11:30', '12:30'))
        ->assertSessionHasNoErrors();
    $this->put("/competitions/{$competition}/fixtures/{$bronze->id}/schedule", scoreUpSchedule($venue, '13:00', '14:00'))
        ->assertSessionHasNoErrors();
    $this->get('/leaderboard')->assertInertia(fn (Assert $page) => $page->has('rows', 3)
        ->where('rows.0.name', 'Team 1')->where('rows.1.name', 'Team 2')->where('rows.2.name', 'Team 3'));
    $runnerUp = DB::table('teams')->where('name', 'Team 2')->value('id');
    $this->get('/leaderboard?team='.$runnerUp)->assertInertia(fn (Assert $page) => $page
        ->has('rows', 1)->where('rows.0.position', 2));
    $this->get('/standings?competition='.$competition)->assertInertia(fn (Assert $page) => $page
        ->has('placements', 3)->where('placements.0.team', 'Team 1'));

    $this->post("/admin/competitions/{$competition}/fixtures/{$final->id}/results/{$title->id}/correct", [
        'home_score' => 1, 'away_score' => 3, 'reason' => 'Score sheet recorded the wrong home team score.',
    ])->assertSessionHasNoErrors();
    expect(DB::table('match_results')->find($title->id)->result_status)->toBe('superseded');
    $this->get('/leaderboard')->assertInertia(fn (Assert $page) => $page->where('rows.0.name', 'Team 2'));
    $this->get('/admin/medals')->assertInertia(fn (Assert $page) => $page->has('awards', 3));
});

test('six seeded teams qualify across groups after an explicit unresolved tie-break', function (): void {
    [, , , $venue, $competition] = createScoreUpCompetition($this, 'group_knockout', teams: 6);
    $this->post("/admin/competitions/{$competition}/generate")->assertSessionHasNoErrors();
    $groups = DB::table('competition_participants')->where('competition_id', $competition)->orderBy('seed_number')->get()->groupBy('group_code');
    expect($groups['A']->pluck('seed_number')->all())->toBe([1, 4, 5]);
    expect($groups['B']->pluck('seed_number')->all())->toBe([2, 3, 6]);
    expect(DB::table('matches')->where('competition_id', $competition)->count())->toBe(9);

    $seeded = DB::table('competition_participants')->where('competition_id', $competition)->pluck('id', 'seed_number');
    $groupMatches = DB::table('matches')->where('competition_id', $competition)->where('stage', 'group')->orderBy('match_code')->get();
    foreach ($groupMatches as $index => $fixture) {
        $this->put("/competitions/{$competition}/fixtures/{$fixture->id}/schedule",
            scoreUpSchedule($venue, sprintf('%02d:00', 9 + $index), sprintf('%02d:00', 10 + $index)))->assertSessionHasNoErrors();
        $awayWins = $fixture->group_code === 'B' && $fixture->home_participant_id === $seeded[6];
        $result = submitScoreUpResult($this, $competition, $fixture, $awayWins || $fixture->group_code === 'A' ? 0 : 2,
            $awayWins ? 2 : 0);
        reviewScoreUpResult($this, $competition, $result);
    }

    expect(competitionFixture($competition, 'R1-M1')->home_participant_id)->toBeNull();
    $this->get('/standings')->assertInertia(fn (Assert $page) => $page
        ->where('standings.A.0.points', 2)->where('standings.A.0.tie_break_required', true)
        ->where('standings.B.0.points', 6));
    $this->post("/admin/competitions/{$competition}/groups/A/tie-break", ['order' => [$seeded[4], $seeded[1], $seeded[6]]])
        ->assertSessionHasErrors('order');
    $this->post("/admin/competitions/{$competition}/groups/A/tie-break", ['order' => [$seeded[4], $seeded[1], $seeded[5]]])
        ->assertSessionHasNoErrors();

    $semiOne = competitionFixture($competition, 'R1-M1');
    $semiTwo = competitionFixture($competition, 'R1-M2');
    expect([$semiOne->home_participant_id, $semiOne->away_participant_id, $semiTwo->home_participant_id, $semiTwo->away_participant_id])
        ->toBe([$seeded[4], $seeded[3], $seeded[2], $seeded[1]]);
    $this->get('/standings')->assertInertia(fn (Assert $page) => $page
        ->where('standings.A.0.team', 'Team 4')->where('standings.A.0.is_qualified', true));
});

test('schedules enforce venue availability and conflicts while keeping previous versions', function (): void {
    [$admin, $edition, $sport, $venue, $competition] = createScoreUpCompetition($this);
    $this->post("/admin/competitions/{$competition}/generate")->assertSessionHasNoErrors();
    $first = competitionFixture($competition, 'R1-M1');
    $second = competitionFixture($competition, 'R1-M2');
    $firstPath = "/competitions/{$competition}/fixtures/{$first->id}/schedule";
    $secondPath = "/competitions/{$competition}/fixtures/{$second->id}/schedule";
    $this->post("/admin/venues/{$venue}/availability", ['available_date' => '2026-12-18',
        'start_time' => '09:00', 'end_time' => '15:00', 'availability_status' => 'available'])->assertSessionHasNoErrors();
    $this->put($firstPath, scoreUpSchedule($venue, '08:00', '09:30'))->assertSessionHasErrors('venue_id');
    $this->put($firstPath, scoreUpSchedule($venue, '09:00', '10:00'))->assertSessionHasNoErrors();
    $this->put($secondPath, scoreUpSchedule($venue, '09:30', '10:30'))->assertSessionHasErrors('venue_id');
    $this->put($secondPath, scoreUpSchedule($venue, '10:00', '11:00', false))->assertSessionHasNoErrors();
    $this->put($secondPath, scoreUpSchedule($venue, '11:00', '12:00'))->assertSessionHasNoErrors();
    expect(DB::table('match_schedules')->where('match_id', $second->id)->count())->toBe(2);
    expect(DB::table('match_schedules')->where('match_id', $second->id)->where('is_current', true)->sole()->scheduled_start)
        ->toBe('2026-12-18 03:00:00');

    $technician = User::factory()->create();
    $this->post('/admin/technician-assignments', [
        'user_id' => $technician->id, 'games_edition_id' => $edition->id, 'sport_id' => $sport,
        'can_enter_results' => false, 'can_submit_results' => false, 'can_manage_schedule' => true,
    ])->assertSessionHasNoErrors();
    $assignment = DB::table('technician_assignments')->sole();
    $this->actingAs($technician)->put($secondPath, scoreUpSchedule($venue, '12:00', '13:00', false))->assertForbidden();
    $final = competitionFixture($competition, 'R2-M1');
    $this->put("/competitions/{$competition}/fixtures/{$final->id}/schedule", scoreUpSchedule($venue, '13:00', '14:00', false))
        ->assertSessionHasNoErrors();
    $this->actingAs($admin)->delete('/admin/technician-assignments/'.$assignment->id)->assertSessionHasNoErrors();
    $this->actingAs($technician)->get("/competitions/{$competition}/manage")->assertForbidden();
});

test('advancement rolls back if the newly determined team would violate its rest period', function (): void {
    [, , , $venue, $competition] = createScoreUpCompetition($this);
    $this->patch("/admin/competitions/{$competition}", [
        'name' => 'Open Cup', 'is_medal_event' => true, 'minimum_rest_minutes' => 30,
        'allow_back_to_back' => false, 'allow_same_day_multiple_matches' => true,
    ])->assertSessionHasNoErrors();
    $this->post("/admin/competitions/{$competition}/generate")->assertSessionHasNoErrors();
    $semi = competitionFixture($competition, 'R1-M1');
    $final = competitionFixture($competition, 'R2-M1');
    $this->put("/competitions/{$competition}/fixtures/{$semi->id}/schedule", scoreUpSchedule($venue, '09:00', '10:00'))
        ->assertSessionHasNoErrors();
    $this->put("/competitions/{$competition}/fixtures/{$final->id}/schedule", scoreUpSchedule($venue, '10:05', '11:00'))
        ->assertSessionHasNoErrors();

    $result = submitScoreUpResult($this, $competition, $semi, 2, 1);
    $review = "/admin/competitions/{$competition}/fixtures/{$semi->id}/results/{$result->id}/review";
    $this->post($review, ['decision' => 'approve'])->assertSessionHasErrors('result');
    expect(DB::table('match_results')->find($result->id)->result_status)->toBe('pending_validation');
    expect(competitionFixture($competition, 'R2-M1')->home_participant_id)->toBeNull();

    $this->put("/competitions/{$competition}/fixtures/{$final->id}/schedule", scoreUpSchedule($venue, '10:30', '11:30'))
        ->assertSessionHasNoErrors();
    $this->post($review, ['decision' => 'approve'])->assertSessionHasNoErrors();
    expect(competitionFixture($competition, 'R2-M1')->home_participant_id)->toBe($semi->home_participant_id);
});

test('single elimination accepts two teams and requires valid consecutive seeds', function (): void {
    [, , , , $competition] = createScoreUpCompetition($this, bronze: true, teams: 2);
    DB::table('competition_participants')->where('competition_id', $competition)->where('seed_number', 2)->update(['seed_number' => 4]);
    $this->post("/admin/competitions/{$competition}/generate")->assertSessionHasErrors('generation');
    expect(DB::table('matches')->where('competition_id', $competition)->count())->toBe(0);
    DB::table('competition_participants')->where('competition_id', $competition)->where('seed_number', 4)->update(['seed_number' => 2]);
    $this->post("/admin/competitions/{$competition}/generate")->assertSessionHasNoErrors();
    expect(DB::table('matches')->where('competition_id', $competition)->count())->toBe(1);
});
