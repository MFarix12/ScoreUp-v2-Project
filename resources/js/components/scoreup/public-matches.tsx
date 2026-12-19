import { PublicTable } from '@/components/scoreup/public-table';
import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import { TeamLogo } from '@/components/scoreup/team-logo';
import { malaysiaTime } from '@/components/tournament/ui';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import type { Fixture } from '@/types/tournament';
import { CompetitionEmpty, matchStatuses } from './public-competition';

export type PublicFixture = Fixture & {
    competition_name: string;
    competition_category: string | null;
    sport_name: string;
    last_round: number;
    local_day: string;
    display_status: keyof typeof matchStatuses;
};

const localTime = new Intl.DateTimeFormat('en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    timeStyle: 'short',
});

function roundTitle(round: number, lastRound: number) {
    const size = 2 ** (lastRound - round + 1);
    if (size === 2) return 'Final';
    if (size === 4) return 'Semi-finals';
    if (size === 8) return 'Quarter-finals';
    return 'Round of ' + size;
}

function stageTitle(fixture: PublicFixture) {
    if (fixture.group_code) return 'Group ' + fixture.group_code;
    if (fixture.stage === 'third_place') return 'Third-place match';
    if (fixture.stage === 'knockout') {
        return roundTitle(fixture.round_number, fixture.last_round);
    }
    return 'Group stage';
}

function teams(fixture: PublicFixture) {
    return [
        {
            side: 'home',
            name: fixture.home_team,
            logo: fixture.home_logo,
            code: fixture.home_code,
            score: fixture.home_score,
            id: fixture.home_participant_id,
        },
        {
            side: 'away',
            name: fixture.away_team,
            logo: fixture.away_logo,
            code: fixture.away_code,
            score: fixture.away_score,
            id: fixture.away_participant_id,
        },
    ];
}

function Status({ fixture }: { fixture: PublicFixture }) {
    return (
        <span
            className="scoreup-match-status"
            data-status={fixture.display_status}
        >
            {matchStatuses[fixture.display_status]}
        </span>
    );
}

function MatchTeams({ fixture }: { fixture: PublicFixture }) {
    const official = fixture.result_status === 'official';
    const measured = fixture.sport_name.toLowerCase() === 'athletics';
    const [home, away] = teams(fixture);
    const start = fixture.scheduled_start;
    const time = start
        ? localTime.format(new Date(start.replace(' ', 'T') + 'Z'))
        : 'TBC';

    return (
        <div className="scoreup-match-teams" data-performance={measured}>
            {[home, away].map(
                (team) =>
                    team && (
                        <div
                            className="scoreup-match-team"
                            data-side={team.side}
                            data-winner={Boolean(
                                team.id &&
                                team.id === fixture.winner_participant_id,
                            )}
                            key={team.side}
                        >
                            {team.name && (
                                <TeamLogo
                                    name={team.name}
                                    code={team.code}
                                    logoUrl={team.logo}
                                    size="sm"
                                />
                            )}
                            <span>
                                {team.name ?? 'To be determined'}
                                {official &&
                                    measured &&
                                    team.score !== null && (
                                        <strong className="scoreup-match-mark">
                                            {team.score}
                                        </strong>
                                    )}
                            </span>
                        </div>
                    ),
            )}
            <span className="scoreup-match-score">
                {official ? (
                    measured ? (
                        'Marks'
                    ) : (
                        <>
                            {fixture.home_score}{' '}
                            <span aria-hidden="true">–</span>{' '}
                            <span className="sr-only">to</span>{' '}
                            {fixture.away_score}
                        </>
                    )
                ) : fixture.display_status === 'postponed' ||
                  fixture.display_status === 'cancelled' ? (
                    '–'
                ) : (
                    time
                )}
            </span>
        </div>
    );
}

function MatchRow({
    fixture,
    compact = false,
    deepLink = false,
}: {
    fixture: PublicFixture;
    compact?: boolean;
    deepLink?: boolean;
}) {
    const stage = stageTitle(fixture);
    const matchup =
        (fixture.home_team ?? 'To be determined') +
        ' and ' +
        (fixture.away_team ?? 'to be determined');
    const competition = [
        fixture.competition_name
            .toLowerCase()
            .startsWith(fixture.sport_name.toLowerCase())
            ? null
            : fixture.sport_name,
        fixture.competition_name,
        fixture.competition_category &&
        !fixture.competition_name
            .toLowerCase()
            .includes(fixture.competition_category.toLowerCase())
            ? fixture.competition_category
            : null,
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <Dialog defaultOpen={deepLink}>
            {!deepLink && (
                <DialogTrigger asChild>
                    {compact ? (
                        <button
                            type="button"
                            className="scoreup-public-table-details"
                            aria-label={'Match details for ' + matchup}
                            title="Match details"
                        >
                            <ArrowUpRight size={17} aria-hidden="true" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="scoreup-match-row"
                            aria-label={
                                'Match details: ' +
                                fixture.match_code +
                                ', ' +
                                matchup +
                                ', ' +
                                matchStatuses[fixture.display_status]
                            }
                        >
                            <span className="scoreup-match-meta">
                                <Status fixture={fixture} />
                                <span>{competition}</span>
                            </span>
                            <MatchTeams fixture={fixture} />
                            <span className="scoreup-match-location">
                                <strong>{stage}</strong>
                                {fixture.venue && <span>{fixture.venue}</span>}
                            </span>
                            <ArrowUpRight
                                className="scoreup-match-open"
                                size={17}
                                aria-hidden="true"
                            />
                        </button>
                    )}
                </DialogTrigger>
            )}
            <DialogContent className="scoreup-competition-dialog">
                <DialogTitle>{fixture.competition_name}</DialogTitle>
                <DialogDescription>
                    {fixture.match_code} · {fixture.sport_name} · {stage}
                </DialogDescription>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <Status fixture={fixture} />
                    <MatchTeams fixture={fixture} />
                </div>
                <dl className="grid gap-4 text-sm">
                    <div className="flex gap-3">
                        <CalendarDays size={18} aria-hidden="true" />
                        <div>
                            <dt className="font-bold">
                                Scheduled start · Malaysia time
                            </dt>
                            <dd>{malaysiaTime(fixture.scheduled_start)}</dd>
                            {fixture.scheduled_end && (
                                <dd>
                                    Scheduled end{' '}
                                    {malaysiaTime(fixture.scheduled_end)}
                                </dd>
                            )}
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <MapPin size={18} aria-hidden="true" />
                        <div>
                            <dt className="font-bold">Venue</dt>
                            <dd>{fixture.venue ?? 'To be confirmed'}</dd>
                        </div>
                    </div>
                </dl>
                {fixture.display_status === 'ongoing' && (
                    <p className="text-sm text-slate-600">
                        Within the scheduled match window. Scores appear after
                        publication.
                    </p>
                )}
                {fixture.display_status === 'pending' && (
                    <p className="text-sm text-slate-600">
                        The official result has yet to be published.
                    </p>
                )}
            </DialogContent>
        </Dialog>
    );
}

export function MatchList({
    fixtures,
    selectedMatch,
    loading,
    error,
}: {
    fixtures: PublicFixture[];
    selectedMatch?: string | null;
    loading?: boolean;
    error?: string;
}) {
    const linkedFixture = fixtures.find(
        (fixture) => fixture.id === selectedMatch,
    );
    return (
        <>
            <PublicTable<PublicFixture>
                layout="matches"
                name="Published matches"
                rows={fixtures}
                rowId={(row) => row.id}
                empty="No published matches match these filters."
                loading={loading}
                error={error}
                selected={(row) => row.id === selectedMatch}
                columns={[
                    {
                        id: 'date',
                        label: 'Date & time',
                        width: '13%',
                        cell: (row) => malaysiaTime(row.scheduled_start),
                    },
                    {
                        id: 'match',
                        label: 'Match',
                        width: '34%',
                        heading: true,
                        cell: (row) => <MatchTeams fixture={row} />,
                    },
                    {
                        id: 'competition',
                        label: 'Competition',
                        width: '16%',
                        cell: (row) => {
                            const name = row.competition_name.toLowerCase();
                            const context = [
                                row.sport_name,
                                row.competition_category,
                            ]
                                .filter(
                                    (part) =>
                                        part &&
                                        !name.includes(part.toLowerCase()),
                                )
                                .join(' · ');
                            return (
                                <>
                                    {row.competition_name}
                                    {context && (
                                        <small className="block">
                                            {context}
                                        </small>
                                    )}
                                </>
                            );
                        },
                    },
                    {
                        id: 'status',
                        label: 'Status',
                        width: '8%',
                        cell: (row) => <Status fixture={row} />,
                    },
                    {
                        id: 'stage',
                        label: 'Stage',
                        width: '9%',
                        cell: stageTitle,
                    },
                    {
                        id: 'venue',
                        label: 'Venue',
                        width: '13%',
                        cell: (row) => row.venue ?? '–',
                    },
                    {
                        id: 'details',
                        label: 'Details',
                        width: '7%',
                        cell: (row) => <MatchRow compact fixture={row} />,
                    },
                ]}
            />
            {linkedFixture && (
                <MatchRow
                    key={linkedFixture.id}
                    deepLink
                    fixture={linkedFixture}
                />
            )}
        </>
    );
}

export function PublicBracket({
    fixtures,
    lastRound,
}: {
    fixtures: PublicFixture[];
    lastRound: number;
}) {
    if (!fixtures.length) {
        return (
            <CompetitionEmpty>
                No published knockout fixtures for this competition.
            </CompetitionEmpty>
        );
    }

    const rounds = [
        ...new Set(
            fixtures
                .filter((fixture) => fixture.stage === 'knockout')
                .map((fixture) => fixture.round_number),
        ),
    ].sort((a, b) => a - b);
    const stages = rounds.map((round) => ({
        name: roundTitle(round, lastRound),
        matches: fixtures
            .filter(
                (fixture) =>
                    fixture.stage === 'knockout' &&
                    fixture.round_number === round,
            )
            .sort((a, b) => a.sequence_number - b.sequence_number),
    }));
    const bronze = fixtures.filter(
        (fixture) => fixture.stage === 'third_place',
    );
    if (bronze.length) stages.push({ name: 'Third place', matches: bronze });

    return (
        <div
            className="scoreup-bracket-scroll"
            role="region"
            aria-label="Knockout bracket"
            tabIndex={0}
        >
            <div className="scoreup-bracket">
                {stages.map(({ name, matches }) => (
                    <section key={name} className="scoreup-bracket-stage">
                        <h2>{name}</h2>
                        <div>
                            {matches.map((fixture) => (
                                <MatchRow key={fixture.id} fixture={fixture} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
}
