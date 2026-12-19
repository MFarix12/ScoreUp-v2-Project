<?php

namespace App\ScoreUp;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use stdClass;

class TournamentGenerator
{
    public function __construct(
        private readonly CompetitionAccess $access,
        private readonly TournamentProgress $progress,
    ) {}

    public function generate(stdClass $competition): void
    {
        DB::transaction(function () use ($competition): void {
            $competition = $this->access->lock($competition);

            if (DB::table('matches')->where('competition_id', $competition->id)->exists()) {
                throw ValidationException::withMessages(['generation' => 'This competition has already been generated.']);
            }

            $participants = DB::table('competition_participants')->where('competition_id', $competition->id)
                ->orderBy('seed_number')->pluck('id', 'seed_number')->all();
            $count = count($participants);
            $groupStage = $competition->format === 'group_knockout';
            $allowed = $groupStage ? [6] : [2, 4, 8, 16, 32];

            if (! in_array($count, $allowed, true) || array_keys($participants) !== range(1, $count)) {
                throw ValidationException::withMessages([
                    'generation' => 'Use consecutive seeds starting at 1. This format supports '.implode(', ', $allowed).' teams.',
                ]);
            }

            if ($groupStage) {
                $this->groupFixtures($competition->id, $participants);
            }

            $size = $groupStage ? 4 : $count;
            $seedOrder = [1, 2];
            for ($bracketSize = 4; $bracketSize <= $size; $bracketSize *= 2) {
                $seeds = [];
                foreach ($seedOrder as $seed) {
                    $seeds[] = $seed;
                    $seeds[] = $bracketSize + 1 - $seed;
                }
                $seedOrder = $seeds;
            }

            $round = 1;
            for ($matches = intdiv($size, 2); $matches > 0; $matches = intdiv($matches, 2)) {
                for ($index = 0; $index < $matches; $index++) {
                    $seeded = $round === 1 && ! $groupStage;
                    $this->create($competition->id, 'knockout', $round, $index + 1,
                        $seeded ? $participants[$seedOrder[$index * 2]] : null,
                        $seeded ? $participants[$seedOrder[$index * 2 + 1]] : null);
                }
                $round++;
            }

            if ($competition->has_third_place && $size >= 4) {
                $this->create($competition->id, 'third_place', $round - 1, 1);
            }

            $this->progress->refreshStatus($competition->id);
        }, attempts: 3);
    }

    /** @param array<int, string> $participants */
    private function groupFixtures(string $competition, array $participants): void
    {
        $groups = ['A' => [1, 4, 5], 'B' => [2, 3, 6]];
        foreach ($groups as $group => $seeds) {
            [$first, $second, $third] = array_map(fn (int $seed): string => $participants[$seed], $seeds);
            DB::table('competition_participants')->whereIn('id', [$first, $second, $third])->update(['group_code' => $group]);
            foreach ([[$first, $second], [$third, $first], [$second, $third]] as $index => [$home, $away]) {
                $this->create($competition, 'group', $index + 1, 1, $home, $away, $group);
            }
        }
    }

    private function create(
        string $competition, string $stage, int $round, int $sequence,
        ?string $home = null, ?string $away = null, ?string $group = null,
    ): void {
        $code = match ($stage) {
            'group' => "G{$group}-{$round}",
            'third_place' => 'BRONZE',
            default => "R{$round}-M{$sequence}",
        };

        DB::table('matches')->insert([
            'id' => (string) Str::uuid(), 'competition_id' => $competition, 'match_code' => $code,
            'stage' => $stage, 'group_code' => $group, 'round_number' => $round, 'sequence_number' => $sequence,
            'home_participant_id' => $home, 'away_participant_id' => $away,
        ]);
    }
}
