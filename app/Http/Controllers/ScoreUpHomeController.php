<?php

namespace App\Http\Controllers;

use App\Models\GamesEdition;
use App\ScoreUp\TournamentRead;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

class ScoreUpHomeController extends Controller
{
    public function __invoke(TournamentRead $tournaments): Response
    {
        $edition = GamesEdition::query()->where('is_public', true)->where('is_active', true)
            ->first(['id', 'name', 'year', 'start_date', 'end_date']);

        return Inertia::render('welcome', [
            'edition' => $edition,
            'upcoming' => $edition ? $tournaments->homeFixtures($edition->id, false)->map(fn (stdClass $row) => [
                'id' => $row->id, 'scheduled_start' => $row->scheduled_start, 'venue' => $row->venue,
                'competition_id' => $row->competition_id, 'category' => $row->competition_category, 'matches' => $this->match($row),
            ]) : [],
            'recentResults' => $edition ? $tournaments->homeFixtures($edition->id, true)->map(fn (stdClass $row) => [
                'id' => $row->id, 'home_score' => (int) $row->home_score, 'away_score' => (int) $row->away_score,
                'winner_participant_id' => $row->winner_participant_id, 'matches' => $this->match($row),
            ]) : [],
            'medalLeaders' => $edition ? $tournaments->medalStandings($edition->id, public: true)->take(3)->map(fn (stdClass $row) => [
                'teamId' => $row->id, 'name' => $row->name, 'code' => $row->code, 'logoUrl' => $this->logo($row->logo_path),
                'gold' => (int) $row->gold, 'silver' => (int) $row->silver, 'bronze' => (int) $row->bronze,
            ]) : [],
        ]);
    }

    /** @return array<string, mixed> */
    private function match(stdClass $row): array
    {
        return [
            'match_code' => $row->match_code, 'competitions' => ['sports' => ['name' => $row->sport_name]],
            'home' => $row->home_participant_id === null ? null : [
                'id' => $row->home_participant_id,
                'teams' => ['name' => $row->home_team, 'code' => $row->home_code, 'logo_url' => $this->logo($row->home_logo_path)],
            ],
            'away' => $row->away_participant_id === null ? null : [
                'id' => $row->away_participant_id,
                'teams' => ['name' => $row->away_team, 'code' => $row->away_code, 'logo_url' => $this->logo($row->away_logo_path)],
            ],
        ];
    }

    private function logo(?string $path): ?string
    {
        return $path ? Storage::disk('public')->url($path) : null;
    }
}
