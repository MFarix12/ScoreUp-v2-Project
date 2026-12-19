<?php

namespace Database\Seeders;

use App\Models\GamesEdition;
use App\Models\Team;
use App\Models\User;
use App\ScoreUp\CompetitionAccess;
use App\ScoreUp\FixtureSchedule;
use App\ScoreUp\MatchResults;
use App\ScoreUp\TournamentGenerator;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use LogicException;
use stdClass;

class SuperUpsiGamesDemoSeeder extends Seeder
{
    private const EDITION = '54bc3937-b986-4fb9-8a12-c507f8684188';

    private const NAME = 'SuperUPSI Games 2026';

    private const START = '2026-12-16';

    private const ZONE = 'Asia/Kuala_Lumpur';

    private const TECHNICIANS = [
        'amina' => 'Amina Irdina Yusuf',
        'zaki' => 'Zaki Aiman Roslan',
        'farah' => 'Farah Adelia Hamzah',
        'idris' => 'Idris Naqi Azhar',
    ];

    /** @var array<string, list<array{CarbonImmutable, CarbonImmutable}>> */
    private array $booked = [];

    public function run(CompetitionAccess $access, TournamentGenerator $generator, FixtureSchedule $schedule, MatchResults $results): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new LogicException('SuperUPSI Games demo data may only be seeded in a local or testing environment.');
        }

        $this->booked = [];
        DB::transaction(function () use ($access, $generator, $schedule, $results): void {
            if (GamesEdition::query()->whereKey(self::EDITION)->exists()) {
                $this->command?->info('SuperUPSI Games demo already exists. No records changed.');

                return;
            }

            if (GamesEdition::query()->where(fn ($query) => $query->where('is_active', true)->orWhere('name', self::NAME))->exists()) {
                throw new LogicException('Use a separate demo database to preserve the existing edition.');
            }

            $dayOne = CarbonImmutable::parse(self::START, self::ZONE);
            $today = CarbonImmutable::now(self::ZONE);
            $snapshot = $today->between($dayOne, $dayOne->addDays(6)->endOfDay())
                ? $today
                : $dayOne->addDays(2)->setTime(16, 22);
            $edition = new GamesEdition([
                'name' => self::NAME, 'year' => 2026, 'start_date' => $dayOne->toDateString(),
                'end_date' => $dayOne->addDays(6)->toDateString(), 'status' => 'active',
                'is_active' => true, 'is_public' => true,
            ]);
            $edition->setAttribute('id', self::EDITION);
            $edition->save();

            $password = env('SUPERUPSI_DEMO_PASSWORD') ?: Str::password(24);
            $admin = User::factory()->create([
                'name' => 'SuperUPSI Demo Administrator', 'email' => 'superupsi-admin@scoreup.test',
                'password' => $password, 'role' => 'admin',
            ]);
            $technicians = collect(self::TECHNICIANS)->map(fn (string $name, string $code): User => User::factory()->create([
                'name' => "$name (Demo)", 'email' => "superupsi-$code@scoreup.test",
                'password' => $password, 'role' => 'sports_technician',
            ]));

            $teams = $this->createTeams($edition);
            $venues = collect(SuperUpsiDemoProgram::VENUES)->map(fn (string $name): string => $this->insert('venues', [
                'games_edition_id' => $edition->id, 'name' => $name,
            ]));
            $programme = $this->createProgramme($access, $generator, $edition, $teams, $venues->all(), $technicians->all());
            $this->scheduleProgramme($results, $schedule, $programme, $admin, $dayOne, $snapshot);
            $this->publishDemoNotes($edition, $admin, $dayOne);
            $this->command?->info('SuperUPSI Games 2026 demo seeded.');
        });
    }

    /** @return list<string> */
    private function createTeams(GamesEdition $edition): array
    {
        $teams = [];
        foreach (SuperUpsiDemoProgram::COLLEGES as $code => [$name, $short, $colours, $captain, $athlete]) {
            $contact = strtolower($code).'@superupsi.example.test';
            $teams[] = Team::query()->create([
                'games_edition_id' => $edition->id, 'code' => $code, 'name' => $name, 'short_name' => $short, 'status' => 'active',
                'description' => "Demo delegation. Sample colours: $colours. Fictional representatives: $captain (captain), $athlete (athlete). Demo contact: $contact.",
            ])->id;
        }

        return $teams;
    }

    /**
     * @param  list<string>  $teams
     * @param  array<string, string>  $venues
     * @param  array<string, User>  $technicians
     * @return list<array{stdClass, stdClass, int, int, User, string, int}>
     */
    private function createProgramme(CompetitionAccess $access, TournamentGenerator $generator, GamesEdition $edition, array $teams, array $venues, array $technicians): array
    {
        $programme = [];
        foreach (SuperUpsiDemoProgram::EVENTS as $index => [$code, $name, $category, $venue, $staff, $duration, $groupDays, $semiDay, $medalDay, $scoreUnit]) {
            $sport = $this->insert('sports', ['games_edition_id' => $edition->id, 'name' => $name, 'code' => $code]);
            $competitionId = $this->insert('competitions', [
                'sport_id' => $sport, 'name' => "$name – $category", 'code' => $code, 'category' => $category,
                'format' => $groupDays === [] ? 'single_elimination' : 'group_knockout',
                'is_medal_event' => true, 'has_third_place' => true, 'minimum_rest_minutes' => 30,
                'allow_back_to_back' => false, 'allow_same_day_multiple_matches' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            $rotated = array_merge(array_slice($teams, $index % count($teams)), array_slice($teams, 0, $index % count($teams)));
            foreach (array_slice($rotated, 0, $groupDays === [] ? 4 : 6) as $seed => $teamId) {
                $this->insert('competition_participants', [
                    'competition_id' => $competitionId, 'team_id' => $teamId, 'seed_number' => $seed + 1,
                ]);
            }
            $technician = $technicians[$staff];
            $this->insert('technician_assignments', [
                'user_id' => $technician->id, 'games_edition_id' => $edition->id, 'sport_id' => $sport,
                'competition_id' => $competitionId, 'scope_id' => $competitionId, 'can_enter_results' => true,
                'can_submit_results' => true, 'can_manage_schedule' => false, 'created_at' => now(), 'updated_at' => now(),
            ]);
            $this->insert('competition_rules', [
                'games_edition_id' => $edition->id, 'sport_id' => $sport, 'competition_id' => $competitionId,
                'title' => "$name – Demo scoring", 'content' => "Record $scoreUnit. Group matches, where scheduled, use the standard ScoreUp standings: three points for a win, one for a draw, and zero for a loss. Knockout matches must identify an advancing side.",
                'is_published' => true, 'published_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
            $competition = $access->lookup($competitionId);
            $generator->generate($competition);

            foreach (DB::table('matches')->where('competition_id', $competitionId)->orderBy('match_code')->get() as $fixture) {
                [$day, $phase] = match ($fixture->stage) {
                    'group' => [$groupDays[$fixture->round_number - 1], (int) $fixture->round_number],
                    'third_place' => [$medalDay, 5],
                    default => (int) $fixture->round_number === 1 ? [$semiDay, 4] : [$medalDay, 5],
                };
                $programme[] = [$competition, $fixture, $day, $phase, $technician, $venues[$venue], $duration];
            }
        }

        usort($programme, static fn (array $left, array $right): int => [$left[2], $left[3], $left[0]->code, $left[1]->match_code]
            <=> [$right[2], $right[3], $right[0]->code, $right[1]->match_code]);

        return $programme;
    }

    /** @param list<array{stdClass, stdClass, int, int, User, string, int}> $programme */
    private function scheduleProgramme(MatchResults $results, FixtureSchedule $schedule, array $programme, User $admin, CarbonImmutable $dayOne, CarbonImmutable $snapshot): void
    {
        $phaseEnds = [];
        foreach ($programme as [$competition, $generated, $day, $phase, $technician, $venue, $duration]) {
            $fixture = $results->fixture($competition, $generated->id);
            $date = $dayOne->addDays($day);
            $start = $date->setTime(8, 0);
            $previousEnd = $phaseEnds[$competition->id][$phase - 1] ?? null;
            if ($previousEnd !== null) {
                $start = $start->max($previousEnd->addMinutes(30));
            }
            if ($competition->code === 'FB' && $fixture->match_code === 'GA-3') {
                $start = $start->max($date->setTime(16, 15));
            }

            $participants = DB::table('competition_participants')->where('competition_id', $competition->id);
            if ($fixture->home_participant_id !== null && $fixture->away_participant_id !== null) {
                $participants->whereIn('id', [$fixture->home_participant_id, $fixture->away_participant_id]);
            }
            // Reserve all eligible colleges when the bracket has not yet determined both sides.
            $resources = ['venue:'.$venue => 10, 'technician:'.$technician->id => 30];
            foreach ($participants->pluck('team_id') as $team) {
                $resources['team:'.$team] = 30;
            }

            [$start, $end] = $this->reserve($resources, $start, $duration, $date->setTime(21, 0), $competition->code.' '.$fixture->match_code);
            $phaseEnds[$competition->id][$phase] = ($phaseEnds[$competition->id][$phase] ?? $end)->max($end);
            $published = ! ($competition->code === 'NB' && $fixture->match_code === 'GB-3');
            $schedule->save($admin, $competition, $fixture->id, [
                'venue_id' => $venue, 'scheduled_start' => $start->toDateTimeString(), 'scheduled_end' => $end->toDateTimeString(),
                'schedule_status' => $published ? 'confirmed' : 'draft', 'is_published' => $published,
                'reason' => 'SuperUPSI Games 2026 demonstration schedule.',
            ]);

            if ($published && $end->addMinutes(12)->lessThanOrEqualTo($snapshot)
                && $fixture->home_participant_id !== null && $fixture->away_participant_id !== null) {
                $this->recordResult($results, $admin, $technician, $competition, $fixture, $end);
            }
        }
    }

    /**
     * @param  array<string, int>  $resources
     * @return array{CarbonImmutable, CarbonImmutable}
     */
    private function reserve(array $resources, CarbonImmutable $first, int $duration, CarbonImmutable $latest, string $fixture): array
    {
        for ($start = $first; ($end = $start->addMinutes($duration))->lessThanOrEqualTo($latest); $start = $start->addMinutes(5)) {
            foreach ($resources as $resource => $buffer) {
                foreach ($this->booked[$resource] ?? [] as [$busyStart, $busyEnd]) {
                    if ($start->lessThan($busyEnd->addMinutes($buffer)) && $end->addMinutes($buffer)->greaterThan($busyStart)) {
                        continue 3;
                    }
                }
            }
            foreach (array_keys($resources) as $resource) {
                $this->booked[$resource][] = [$start, $end];
            }

            return [$start, $end];
        }

        throw new LogicException("No conflict-free demo slot for $fixture on {$first->toDateString()}.");
    }

    private function recordResult(MatchResults $results, User $admin, User $technician, stdClass $competition, stdClass $fixture, CarbonImmutable $end): void
    {
        [$group, $knockout] = SuperUpsiDemoProgram::SCORES[$competition->code];
        [$home, $away] = match ($fixture->stage) {
            'group' => $group[$fixture->round_number - 1],
            'third_place' => $knockout[3],
            default => $knockout[$fixture->round_number === 1 ? $fixture->sequence_number - 1 : 2],
        };
        Carbon::withTestNow($end->addMinutes(5)->utc(), fn () => $results->submit($technician, $competition, $fixture->id, [
            'home_score' => $home, 'away_score' => $away,
            'notes' => 'Fictional SuperUPSI Games demonstration result.',
        ]));

        if (in_array($competition->code.' '.$fixture->match_code, ['FB GB-2', 'FS GA-1'], true)) {
            return;
        }

        $review = DB::table('match_results')->where('match_id', $fixture->id)->where('result_status', 'pending_validation')->sole();
        Carbon::withTestNow($end->addMinutes(12)->utc(), fn () => $results->review($admin, $competition, $fixture->id, $review->id, true, null));
    }

    private function publishDemoNotes(GamesEdition $edition, User $admin, CarbonImmutable $dayOne): void
    {
        $this->insert('announcements', [
            'games_edition_id' => $edition->id, 'title' => 'SuperUPSI Games 2026 demonstration',
            'body' => 'This seven-day sample programme at Universiti Pendidikan Sultan Idris is for ScoreUp testing. Scores, names, contacts and schedules are fictional.',
            'priority' => 'normal', 'is_published' => true, 'published_at' => $dayOne->utc(),
            'created_by' => $admin->id, 'updated_by' => $admin->id, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    /** @param array<string, mixed> $attributes */
    private function insert(string $table, array $attributes): string
    {
        $id = (string) Str::uuid();
        DB::table($table)->insert(['id' => $id, ...$attributes]);

        return $id;
    }
}
