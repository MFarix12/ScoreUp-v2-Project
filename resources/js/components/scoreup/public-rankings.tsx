import { Medal } from 'lucide-react';
import { TableBadge } from '@/components/scoreup/data-table';
import { PublicTable, publicNumber } from '@/components/scoreup/public-table';
import { TeamLogo } from '@/components/scoreup/team-logo';
import { malaysiaTime } from '@/components/tournament/ui';
import type { GroupRow, MedalRow, Placement } from '@/types/tournament';
import { CompetitionEmpty } from './public-competition';

type PublicMedalRow = MedalRow & { position: number };
export type PublicGroupRow = GroupRow & {
    code: string;
    logo: string | null;
    form: ('W' | 'D' | 'L')[];
    next: { opponent: string | null; start: string } | null;
};

const medals = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
const medalKeys = ['gold', 'silver', 'bronze'] as const;
const outcomes = { W: 'Won', D: 'Drawn', L: 'Lost' };

export function PublicMedalTable({
    rows,
    loading,
    error,
}: {
    rows: PublicMedalRow[];
    loading?: boolean;
    error?: string;
}) {
    return (
        <PublicTable<PublicMedalRow>
            layout="medals"
            name="Overall medal rankings"
            rows={rows}
            rowId={(row) => row.id}
            highlight={(row) => row.position <= 3}
            empty="No published medals match these filters."
            loading={loading}
            error={error}
            columns={[
                {
                    ...publicNumber<PublicMedalRow>(
                        'position',
                        'Rank',
                        (row) => row.position,
                    ),
                    width: '10%',
                    emphasized: true,
                },
                {
                    id: 'team',
                    label: 'College / team',
                    width: '46%',
                    heading: true,
                    cell: (row) => (
                        <span className="scoreup-ranking-team">
                            <TeamLogo
                                name={row.name}
                                code={row.code}
                                logoUrl={row.logo}
                                size="sm"
                            />
                            <span>{row.name}</span>
                        </span>
                    ),
                },
                ...medalKeys.map((medal) => ({
                    ...publicNumber(
                        medal,
                        medals[medal],
                        (row: PublicMedalRow) => row[medal],
                    ),
                    width: '11%',
                    label: (
                        <span
                            className="scoreup-medal-heading"
                            data-medal={medal}
                        >
                            <Medal size={17} aria-hidden="true" />{' '}
                            {medals[medal]}
                        </span>
                    ),
                })),
                {
                    ...publicNumber<PublicMedalRow>(
                        'total',
                        'Total',
                        (row) => row.total,
                    ),
                    width: '11%',
                    emphasized: true,
                },
            ]}
        />
    );
}

export function PublicStandings({
    groups,
    sport,
    loading,
    error,
}: {
    groups: Record<string, PublicGroupRow[]>;
    sport?: string;
    loading?: boolean;
    error?: string;
}) {
    const entries = Object.entries(groups);
    if (!entries.length && !loading && !error)
        return (
            <CompetitionEmpty>
                No published group standings match these filters.
            </CompetitionEmpty>
        );
    const goals = /^(football|futsal)$/i.test(sport ?? '');

    return (
        <div className="scoreup-match-days">
            {(entries.length
                ? entries
                : [['', []] as [string, PublicGroupRow[]]]
            ).map(([group, rows]) => (
                <section key={group} className="scoreup-ranking-group">
                    {group && <h2>Group {group}</h2>}
                    <PublicTable<PublicGroupRow>
                        layout="standings"
                        name={
                            group
                                ? 'Group ' + group + ' standings'
                                : 'Group standings'
                        }
                        rows={rows}
                        rowId={(row) => row.id}
                        empty="No published standings for this group."
                        loading={loading}
                        error={error}
                        columns={[
                            {
                                ...publicNumber<PublicGroupRow>(
                                    'position',
                                    'Pos.',
                                    (row) => row.position,
                                    'Position',
                                ),
                                width: '6%',
                            },
                            {
                                id: 'team',
                                label: 'Team',
                                width: '25%',
                                heading: true,
                                cell: (row) => (
                                    <span className="scoreup-ranking-team">
                                        <TeamLogo
                                            name={row.team}
                                            code={row.code}
                                            logoUrl={row.logo}
                                            size="sm"
                                        />
                                        <span className="grid justify-items-start gap-1">
                                            {row.team}
                                            {row.tie_break_required && (
                                                <TableBadge value="tie_break_required" />
                                            )}
                                            {row.is_qualified && (
                                                <TableBadge value="qualified" />
                                            )}
                                        </span>
                                    </span>
                                ),
                            },
                            publicNumber(
                                'played',
                                'P',
                                (row) => row.played,
                                'Played',
                            ),
                            publicNumber('wins', 'W', (row) => row.wins, 'Won'),
                            publicNumber(
                                'draws',
                                'D',
                                (row) => row.draws,
                                'Drawn',
                            ),
                            publicNumber(
                                'losses',
                                'L',
                                (row) => row.losses,
                                'Lost',
                            ),
                            publicNumber(
                                'for',
                                goals ? 'GF' : 'SF',
                                (row) => row.goals_for,
                                goals ? 'Goals for' : 'Score for',
                            ),
                            publicNumber(
                                'against',
                                goals ? 'GA' : 'SA',
                                (row) => row.goals_against,
                                goals ? 'Goals against' : 'Score against',
                            ),
                            publicNumber(
                                'difference',
                                goals ? 'GD' : 'SD',
                                (row) => row.goal_difference,
                                goals ? 'Goal difference' : 'Score difference',
                            ),
                            {
                                ...publicNumber<PublicGroupRow>(
                                    'points',
                                    'Pts',
                                    (row) => row.points,
                                    'Points',
                                ),
                                emphasized: true,
                            },
                            {
                                id: 'form',
                                label: 'Recent form',
                                width: '12%',
                                cell: (row) => (
                                    <span className="scoreup-form-tokens">
                                        {row.form.length
                                            ? row.form.map((result, index) => (
                                                  <span
                                                      key={index}
                                                      data-result={result}
                                                      title={outcomes[result]}
                                                  >
                                                      <span aria-hidden="true">
                                                          {result}
                                                      </span>
                                                      <span className="sr-only">
                                                          {outcomes[result]}
                                                      </span>
                                                  </span>
                                              ))
                                            : '–'}
                                    </span>
                                ),
                            },
                            {
                                id: 'next',
                                label: 'Next match',
                                width: '17%',
                                cell: (row) =>
                                    row.next ? (
                                        <span className="scoreup-ranking-next">
                                            <strong>
                                                {row.next.opponent ??
                                                    'Opponent to be determined'}
                                            </strong>
                                            <small>
                                                {malaysiaTime(row.next.start)}
                                            </small>
                                        </span>
                                    ) : (
                                        '–'
                                    ),
                            },
                        ]}
                    />
                </section>
            ))}
        </div>
    );
}

export function PublicPlacements({ rows }: { rows: Placement[] }) {
    return (
        <PublicTable<Placement>
            name="Final placements"
            rows={rows}
            rowId={(row) => row.position}
            empty="No final placements yet."
            columns={[
                {
                    ...publicNumber<Placement>(
                        'position',
                        'Position',
                        (row) => row.position,
                    ),
                    width: '25%',
                    emphasized: true,
                },
                {
                    id: 'team',
                    label: 'Team',
                    heading: true,
                    cell: (row) => row.team,
                },
            ]}
        />
    );
}
