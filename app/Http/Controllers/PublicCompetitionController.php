<?php

namespace App\Http\Controllers;

use App\Models\GamesEdition;
use App\ScoreUp\CompetitionAccess;
use App\ScoreUp\TournamentProgress;
use App\ScoreUp\TournamentRead;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

class PublicCompetitionController extends Controller
{
    private const ZONE = 'Asia/Kuala_Lumpur';

    private const STATUSES = ['upcoming', 'ongoing', 'completed', 'pending', 'postponed', 'cancelled'];

    public function __construct(
        private readonly CompetitionAccess $access,
        private readonly TournamentRead $read,
        private readonly TournamentProgress $progress,
    ) {}

    public function matches(Request $request): Response
    {
        [$edition, $editions] = $this->editions($request);
        $bracket = $request->routeIs('public.bracket') || $request->query('tab') === 'bracket';
        $now = now()->toImmutable();
        $fixtures = $edition ? $this->read->publicFixtures($edition->id) : collect();
        [$sports, $competitions, $sport, $competition] = $this->competitionFilters($request, $edition, $fixtures, chooseCompetition: $bracket);
        $selected = $this->filterFixtures(
            $fixtures,
            $competitions->when($sport !== '', fn (Collection $events) => $events->where('sport_id', $sport)),
            $competition,
        );
        $teams = $bracket ? collect() : $this->fixtureTeams($fixtures);
        $team = $this->choice($teams, $request->query('team'));
        $requestedStatus = $request->query('status', $request->routeIs('public.results') ? 'completed' : '');
        $status = ! $bracket && in_array($requestedStatus, self::STATUSES, true) ? $requestedStatus : '';
        $matches = $selected
            ->when($bracket, fn (Collection $rows) => $rows->whereIn('stage', ['knockout', 'third_place']))
            ->when($team !== '', fn (Collection $rows) => $rows->filter(fn (stdClass $match) => in_array($team, [$match->home_team_id, $match->away_team_id], true)))
            ->map(fn (stdClass $match) => $this->presentFixture($match, $now))
            ->when($status !== '', fn (Collection $rows) => $rows->where('display_status', $status))
            ->sortBy('scheduled_start')->values();
        $days = $bracket ? collect() : $matches->pluck('local_day')->unique()->sort()->values();
        $today = $now->setTimezone(self::ZONE)->toDateString();
        $requestedDay = $request->query('day');
        $day = match (true) {
            $days->containsStrict($requestedDay) => $requestedDay,
            $requestedDay === null && $request->routeIs('public.matches') && $days->containsStrict($today) => $today,
            default => 'all',
        };

        return Inertia::render('public/matches', [
            'tab' => $bracket ? 'bracket' : 'matches',
            'edition' => $edition?->only(['id', 'name', 'year', 'start_date']),
            'editions' => $editions,
            'sports' => $sports,
            'competitions' => $competitions,
            'teams' => $teams,
            'filters' => compact('sport', 'competition', 'team', 'day', 'status'),
            'days' => $days,
            'fixtures' => $matches->when($day !== 'all', fn (Collection $rows) => $rows->where('local_day', $day)->values()),
            'lastRound' => $bracket ? (int) ($competitions->firstWhere('id', $competition)->last_round ?? 0) : 0,
        ]);
    }

    public function leaderboard(Request $request): Response
    {
        [$edition, $editions] = $this->editions($request);
        $isStandings = $request->routeIs('public.standings') || $request->query('tab') === 'standings';
        $sports = $competitions = $teams = $rows = $placements = collect();
        $sport = $competition = $team = '';
        $standings = [];

        if ($edition && $isStandings) {
            $fixtures = $this->read->publicFixtures($edition->id);
            $legacyCategory = $request->routeIs('public.standings') && $request->filled('competition');
            [$sports, $competitions, $sport, $competition] = $this->competitionFilters($request, $edition, $fixtures, groupOnly: ! $legacyCategory, chooseCompetition: true);
            if ($competition !== '') {
                $standings = $this->rankedGroups($competition, $fixtures->where('competition_id', $competition));
                $teams = collect($standings)->flatten(1)->map(fn (array $row) => [
                    'id' => $row['team_id'], 'name' => $row['team'],
                ])->unique('id')->sortBy('name')->values();
                $team = $this->choice($teams, $request->query('team'));
                $placements = $team === '' ? $this->read->publicPlacements($competition) : collect();
                if ($team !== '') {
                    $standings = array_filter(array_map(
                        fn (array $group) => array_values(array_filter($group, fn (array $row) => $row['team_id'] === $team)),
                        $standings,
                    ));
                }
            }
        } elseif ($edition) {
            $rows = $this->read->medalStandings($edition->id, public: true)->values()->map(fn (stdClass $row, int $index) => [
                'id' => $row->id, 'name' => $row->name, 'code' => $row->code, 'position' => $index + 1,
                'gold' => (int) $row->gold, 'silver' => (int) $row->silver, 'bronze' => (int) $row->bronze, 'total' => (int) $row->total,
                'logo' => $row->logo_path ? Storage::disk('public')->url($row->logo_path) : null,
            ]);
            $teams = $rows->map(fn (array $row) => ['id' => $row['id'], 'name' => $row['name']])->sortBy('name')->values();
            $team = $this->choice($teams, $request->query('team'));
            if ($team !== '') {
                $rows = $rows->where('id', $team)->values();
            }
        }

        return Inertia::render('public/leaderboard', [
            'tab' => $isStandings ? 'standings' : 'medals',
            'edition' => $edition?->only(['id', 'name', 'year', 'start_date']),
            'editions' => $editions,
            'sports' => $sports,
            'competitions' => $competitions,
            'teams' => $teams,
            'filters' => compact('sport', 'competition', 'team'),
            'rows' => $rows,
            'standings' => (object) $standings,
            'placements' => $placements,
        ]);
    }

    /** @return array{?GamesEdition, Collection<int, GamesEdition>} */
    private function editions(Request $request): array
    {
        $editions = GamesEdition::query()->where('is_public', true)
            ->where(fn ($query) => $query->where('is_active', true)->orWhereIn('status', ['completed', 'archived']))
            ->orderByDesc('is_active')->orderByDesc('start_date')->orderBy('name')
            ->get(['id', 'name', 'year', 'start_date']);
        $requested = $request->query('edition');
        $edition = is_string($requested) && $requested !== ''
            ? $editions->firstWhere('id', $requested)
            : $editions->first();

        return [$edition, $editions];
    }

    /**
     * @param  Collection<int, stdClass>  $fixtures
     * @return array{Collection<int, array{id: string, name: string}>, Collection<int, stdClass>, string, string}
     */
    private function competitionFilters(Request $request, ?GamesEdition $edition, Collection $fixtures, bool $groupOnly = false, bool $chooseCompetition = false): array
    {
        if (! $edition) {
            return [collect(), collect(), '', ''];
        }

        $catalog = $this->access->competitions()->where('sports.games_edition_id', $edition->id)
            ->whereIn('competitions.id', $fixtures->pluck('competition_id')->unique()->all())
            ->when($groupOnly, fn ($query) => $query->where('competitions.format', 'group_knockout'))
            ->select(['competitions.id', 'competitions.name', 'competitions.category', 'competitions.sport_id', 'sports.name as sport_name'])
            ->selectSub(DB::table('matches as bracket')->whereColumn('bracket.competition_id', 'competitions.id')
                ->where('bracket.stage', 'knockout')->selectRaw('MAX(bracket.round_number)'), 'last_round')
            ->orderBy('sports.name')->orderBy('competitions.name')->get();
        $sports = $catalog->unique('sport_id')->map(fn (stdClass $event) => ['id' => (string) $event->sport_id, 'name' => (string) $event->sport_name])->values();
        $sport = $this->choice($sports, $request->query('sport'));
        $competitions = $catalog->when($sport !== '', fn (Collection $events) => $events->where('sport_id', $sport))->values();
        $competition = $this->choice($competitions, $request->query('competition'));
        if ($chooseCompetition && $competition === '') {
            $competition = (string) ($competitions->first()->id ?? '');
        }

        return [$sports, $catalog, $sport, $competition];
    }

    /** @param Collection<array-key, mixed> $options */
    private function choice(Collection $options, mixed $requested): string
    {
        return is_string($requested) && $options->pluck('id')->containsStrict($requested) ? $requested : '';
    }

    /**
     * @param  Collection<int, stdClass>  $fixtures
     * @param  Collection<int, stdClass>  $competitions
     * @return Collection<int, stdClass>
     */
    private function filterFixtures(Collection $fixtures, Collection $competitions, string $competition): Collection
    {
        $events = $competitions->keyBy('id');

        return $fixtures
            ->filter(fn (stdClass $fixture) => $events->has($fixture->competition_id) && ($competition === '' || $competition === $fixture->competition_id))
            ->map(function (stdClass $fixture) use ($events): stdClass {
                $event = $events->get($fixture->competition_id);
                $fixture->competition_name = $event->name;
                $fixture->competition_category = $event->category;
                $fixture->sport_name = $event->sport_name;
                $fixture->last_round = (int) $event->last_round;

                return $fixture;
            });
    }

    /**
     * @param  Collection<int, stdClass>  $fixtures
     * @return Collection<int, array{id: string, name: string}>
     */
    private function fixtureTeams(Collection $fixtures): Collection
    {
        return $fixtures->flatMap(fn (stdClass $fixture) => [
            ['id' => $fixture->home_team_id, 'name' => $fixture->home_team],
            ['id' => $fixture->away_team_id, 'name' => $fixture->away_team],
        ])->filter(fn (array $team) => $team['id'] !== null)
            ->map(fn (array $team) => ['id' => (string) $team['id'], 'name' => (string) $team['name']])
            ->unique('id')->sortBy('name')->values();
    }

    private function presentFixture(stdClass $fixture, CarbonImmutable $now): stdClass
    {
        $start = CarbonImmutable::parse($fixture->scheduled_start, 'UTC');
        $end = CarbonImmutable::parse($fixture->scheduled_end, 'UTC');
        $fixture->local_day = $start->setTimezone(self::ZONE)->toDateString();
        $fixture->display_status = match (true) {
            $fixture->result_status === 'official' => 'completed',
            $fixture->schedule_status === 'cancelled' => 'cancelled',
            $fixture->schedule_status === 'postponed' => 'postponed',
            $now->lt($start) => 'upcoming',
            $now->lt($end) => 'ongoing',
            default => 'pending',
        };
        unset($fixture->schedule_reason);

        return $fixture;
    }

    /**
     * @param  Collection<int, stdClass>  $fixtures
     * @return array<array-key, list<array<string, mixed>>>
     */
    private function rankedGroups(string $competition, Collection $fixtures): array
    {
        $teams = DB::table('competition_participants as p')->join('teams as t', 't.id', '=', 'p.team_id')
            ->where('p.competition_id', $competition)->get(['p.id', 't.id as team_id', 't.code', 't.logo_path'])->keyBy('id');
        $recent = $fixtures->where('stage', 'group')->where('result_status', 'official')
            ->sortByDesc('scheduled_start');
        $future = $fixtures->where('schedule_status', 'confirmed')->whereNull('result_status')
            ->where('scheduled_start', '>=', now()->utc()->toDateTimeString())->sortBy('scheduled_start');

        return array_map(fn (array $group): array => array_map(function (array $row) use ($teams, $recent, $future): array {
            $team = $teams->get($row['id']);
            $plays = fn (stdClass $match) => in_array($row['id'], [$match->home_participant_id, $match->away_participant_id], true);
            $form = $recent->filter($plays)->take(5)->reverse()->values()->map(function (stdClass $match) use ($row): string {
                if ($match->home_score === $match->away_score) {
                    return 'D';
                }

                return ($match->home_score > $match->away_score) === ($row['id'] === $match->home_participant_id) ? 'W' : 'L';
            });
            $next = $future->first($plays);
            $opponent = $next && $next->home_participant_id === $row['id'] ? $next->away_team : $next?->home_team;

            return [
                ...$row,
                'team_id' => $team->team_id,
                'code' => $team->code,
                'logo' => $team->logo_path ? Storage::disk('public')->url($team->logo_path) : null,
                'form' => $form,
                'next' => $next ? ['opponent' => $opponent, 'start' => $next->scheduled_start] : null,
            ];
        }, $group), $this->progress->standings($competition, public: true));
    }
}
