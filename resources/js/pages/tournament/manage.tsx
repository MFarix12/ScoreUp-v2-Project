import {
    DataTable,
    numberColumn,
    TableBadge,
    TableDelete,
    textColumn,
} from '@/components/scoreup/data-table';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { Input } from '@/components/ui/input';
import FixtureActions from '@/components/tournament/fixture-actions';
import {
    FormErrors,
    formatStatus,
    GroupTable,
    malaysiaTime,
    Panel,
    Placements,
    SelectField,
} from '@/components/tournament/ui';
import type {
    Competition,
    Fixture,
    GroupRow,
    Option,
    Participant,
    Placement,
    Review,
} from '@/types/tournament';

type Props = {
    competition: Competition;
    isAdmin: boolean;
    participants: Participant[];
    availableTeams: Option[];
    fixtures: Fixture[];
    venues: Option[];
    canSubmit: boolean;
    canSchedule: boolean;
    standings: Record<string, GroupRow[]>;
    placements: Placement[];
    history: Review[];
};

export default function Manage({
    competition,
    isAdmin,
    participants,
    availableTeams,
    fixtures,
    venues,
    canSubmit,
    canSchedule,
    standings,
    placements,
    history,
}: Props) {
    const adminPath = '/admin/competitions/' + competition.id;
    const generated = fixtures.length > 0;
    const canGenerate = isAdmin && !generated;
    const requestedTab = new URLSearchParams(usePage().url.split('?')[1]).get(
        'tab',
    );
    const defaultTab =
        requestedTab === 'Teams' || requestedTab === 'Standings'
            ? requestedTab
            : !generated && isAdmin
              ? 'Teams'
              : 'Fixtures';
    const [tab, setTab] = useState(defaultTab);
    const { errors } = usePage().props;
    const tabs = [
        'Fixtures',
        'Teams',
        'Standings',
        ...(isAdmin ? ['Result history', 'Settings'] : []),
    ];
    const groups = new Map<string, Fixture[]>();
    const rounds = fixtures
        .filter((fixture) => fixture.stage === 'knockout')
        .map((fixture) => fixture.round_number);
    const finalRound = Math.max(0, ...rounds);
    for (const fixture of fixtures) {
        const label =
            fixture.stage === 'group'
                ? 'Group ' + fixture.group_code
                : fixture.stage === 'third_place'
                  ? 'Third-place match'
                  : finalRound === fixture.round_number
                    ? 'Final'
                    : finalRound - 1 === fixture.round_number
                      ? 'Semifinals'
                      : 'Round ' + fixture.round_number;
        const group = groups.get(label) ?? [];
        group.push(fixture);
        groups.set(label, group);
    }
    return (
        <div className="space-y-6">
            <Head title={competition.name} />
            <Link
                href={isAdmin ? '/admin/competitions' : '/technician/matches'}
                className="text-sm underline"
            >
                Competitions
            </Link>
            <StaffPageHeader
                description={
                    competition.sport_name +
                    ' · ' +
                    (competition.format === 'group_knockout'
                        ? 'Groups followed by knockout'
                        : 'Single elimination') +
                    ' · ' +
                    formatStatus(competition.status) +
                    (competition.category ? ' · ' + competition.category : '')
                }
            />{' '}
            <nav
                aria-label="Competition controls"
                className="flex flex-wrap gap-2"
            >
                {tabs.map((item) => (
                    <Button
                        key={item}
                        type="button"
                        variant={tab === item ? 'default' : 'outline'}
                        onClick={() => setTab(item)}
                        aria-pressed={tab === item}
                    >
                        {item}
                    </Button>
                ))}
            </nav>
            <FormErrors errors={errors} />
            {tab === 'Fixtures' &&
                (generated ? (
                    <div className="grid min-w-0 items-start gap-4">
                        {[...groups.entries()].map(([label, matches]) => (
                            <Panel key={label} title={label}>
                                {matches.map((fixture) => (
                                    <FixtureActions
                                        key={fixture.id}
                                        fixture={fixture}
                                        competitionId={competition.id}
                                        venues={venues}
                                        isAdmin={isAdmin}
                                        canSubmit={canSubmit}
                                        canSchedule={canSchedule}
                                    />
                                ))}
                            </Panel>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        Fixtures will appear after the tournament is generated.
                    </p>
                ))}
            {tab === 'Teams' && (
                <div className="grid items-start gap-4 lg:grid-cols-2">
                    <Panel title="Seeded teams">
                        <DataTable<Participant>
                            name="Seeded teams"
                            rows={participants}
                            rowId={(row) => row.id}
                            empty="No teams have entered this competition."
                            filters={[
                                {
                                    label: 'Group',
                                    value: (row) => row.group_code,
                                },
                            ]}
                            columns={[
                                numberColumn('Seed', (row) => row.seed_number),
                                textColumn('Team', (row) => row.name, {
                                    heading: true,
                                }),
                                textColumn('Group', (row) => row.group_code),
                                ...(canGenerate
                                    ? [
                                          {
                                              id: 'actions',
                                              label: 'Actions',
                                              align: 'end' as const,
                                              cell: (row: Participant) => (
                                                  <TableDelete
                                                      label="Remove team"
                                                      question={
                                                          'Remove ' +
                                                          row.name +
                                                          ' from this competition?'
                                                      }
                                                      onConfirm={() =>
                                                          router.delete(
                                                              adminPath +
                                                                  '/participants/' +
                                                                  row.id,
                                                              {
                                                                  preserveScroll: true,
                                                              },
                                                          )
                                                      }
                                                  />
                                              ),
                                          },
                                      ]
                                    : []),
                            ]}
                        />
                        {canGenerate && (
                            <>
                                <p className="text-sm text-muted-foreground">
                                    Use consecutive seeds starting at 1.{' '}
                                    {competition.format === 'group_knockout'
                                        ? 'Group-to-knockout uses exactly six teams.'
                                        : 'Single elimination supports 2, 4, 8, 16 or 32 teams.'}
                                </p>
                                <Button
                                    type="button"
                                    disabled={participants.length < 2}
                                    onClick={() => {
                                        if (
                                            window.confirm(
                                                'Generate fixtures and lock the seeded teams?',
                                            )
                                        ) {
                                            router.post(
                                                adminPath + '/generate',
                                                {},
                                                {
                                                    preserveScroll: true,
                                                    onSuccess: () =>
                                                        setTab('Fixtures'),
                                                },
                                            );
                                        }
                                    }}
                                >
                                    Generate fixtures
                                </Button>
                            </>
                        )}
                    </Panel>
                    {canGenerate && availableTeams.length > 0 && (
                        <ParticipantForm
                            key={availableTeams.map(({ id }) => id).join(',')}
                            path={adminPath}
                            teams={availableTeams}
                            participants={participants}
                        />
                    )}
                </div>
            )}
            {tab === 'Standings' && (
                <div className="space-y-4">
                    {Object.entries(standings).map(([group, rows]) => (
                        <Panel key={group} title={'Group ' + group}>
                            <GroupTable
                                rows={rows}
                                name={'Group ' + group + ' standings'}
                            />
                            {isAdmin &&
                                rows.some((row) => row.tie_break_required) && (
                                    <TieBreakForm
                                        rows={rows}
                                        path={
                                            adminPath +
                                            '/groups/' +
                                            group +
                                            '/tie-break'
                                        }
                                    />
                                )}
                        </Panel>
                    ))}
                    {placements.length > 0 && (
                        <Panel title="Placements">
                            <Placements rows={placements} />
                        </Panel>
                    )}
                    {Object.keys(standings).length === 0 &&
                        placements.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                Standings and placements will appear as results
                                become official.
                            </p>
                        )}
                </div>
            )}
            {tab === 'Result history' && isAdmin && (
                <Panel title="Result history">
                    <DataTable<Review>
                        name="Competition result history"
                        rows={history}
                        rowId={(row) => row.id}
                        empty="No results submitted."
                        filters={[
                            {
                                label: 'Result status',
                                value: (row) => row.result_status,
                            },
                        ]}
                        columns={[
                            textColumn('Match', (row) => row.match_code, {
                                heading: true,
                            }),
                            numberColumn('Home', (row) => row.home_score),
                            numberColumn('Away', (row) => row.away_score),
                            textColumn('Status', (row) => row.result_status, {
                                cell: (row) => (
                                    <TableBadge value={row.result_status} />
                                ),
                            }),
                            textColumn('Submitted', (row) => row.submitted_at, {
                                cell: (row) => malaysiaTime(row.submitted_at),
                            }),
                            textColumn('Submitted by', (row) => row.submitter),
                            textColumn('Reviewed by', (row) => row.reviewer),
                            textColumn('Notes', (row) => row.notes, {
                                cell: (row) =>
                                    row.notes ? (
                                        <p className="scoreup-table-copy">
                                            {row.notes}
                                        </p>
                                    ) : (
                                        '–'
                                    ),
                            }),
                            textColumn(
                                'Review reason',
                                (row) => row.review_reason,
                                {
                                    cell: (row) =>
                                        row.review_reason ? (
                                            <p className="scoreup-table-copy">
                                                {row.review_reason}
                                            </p>
                                        ) : (
                                            '–'
                                        ),
                                },
                            ),
                        ]}
                    />
                </Panel>
            )}
            {tab === 'Settings' && isAdmin && (
                <SettingsForm competition={competition} path={adminPath} />
            )}
        </div>
    );
}

function ParticipantForm({
    path,
    teams,
    participants,
}: {
    path: string;
    teams: Option[];
    participants: Participant[];
}) {
    const used = new Set(
        participants.map(({ seed_number }) => Number(seed_number)),
    );
    let nextSeed = 1;
    while (used.has(nextSeed)) nextSeed++;
    const form = useForm({
        team_id: teams[0]?.id ?? '',
        seed_number: nextSeed.toString(),
    });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(path + '/participants', { preserveScroll: true });
    }
    return (
        <Panel title="Register team">
            <form onSubmit={save} className="scoreup-form-grid">
                <SelectField
                    label="Team"
                    value={form.data.team_id}
                    onChange={(event) =>
                        form.setData('team_id', event.target.value)
                    }
                >
                    {teams.map((team) => (
                        <option key={team.id} value={team.id}>
                            {team.name}
                        </option>
                    ))}
                </SelectField>
                <label className="grid gap-1 text-sm">
                    Seed
                    <Input
                        type="number"
                        required
                        min={1}
                        max={32}
                        value={form.data.seed_number}
                        onChange={(event) =>
                            form.setData('seed_number', event.target.value)
                        }
                    />
                </label>
                <FormErrors errors={form.errors} />
                <Button disabled={form.processing}>Register team</Button>
            </form>
        </Panel>
    );
}

function TieBreakForm({ rows, path }: { rows: GroupRow[]; path: string }) {
    const form = useForm({ order: rows.map((row) => row.id) });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(path, { preserveScroll: true });
    }
    return (
        <form onSubmit={save} className="scoreup-form-grid border-t pt-4">
            <p className="text-sm">
                Record the official order for teams still tied on points, goal
                difference and goals scored.
            </p>
            {form.data.order.map((value, index) => (
                <SelectField
                    key={index}
                    label={'Priority ' + (index + 1)}
                    value={value}
                    onChange={(event) =>
                        form.setData(
                            'order',
                            form.data.order.map((id, i) =>
                                i === index ? event.target.value : id,
                            ),
                        )
                    }
                >
                    {rows.map((row) => (
                        <option key={row.id} value={row.id}>
                            {row.team}
                        </option>
                    ))}
                </SelectField>
            ))}
            <FormErrors errors={form.errors} />
            <Button disabled={form.processing}>Resolve tie</Button>
        </form>
    );
}

function SettingsForm({
    competition,
    path,
}: {
    competition: Competition;
    path: string;
}) {
    const form = useForm({
        name: competition.name,
        category: competition.category ?? '',
        is_medal_event: Boolean(competition.is_medal_event),
        allow_back_to_back: Boolean(competition.allow_back_to_back),
        allow_same_day_multiple_matches: Boolean(
            competition.allow_same_day_multiple_matches,
        ),
        minimum_rest_minutes: String(competition.minimum_rest_minutes),
    });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.patch(path, { preserveScroll: true });
    }
    return (
        <Panel title="Competition and scheduling settings">
            <form onSubmit={save} className="scoreup-form-grid">
                <label className="grid gap-1 text-sm">
                    Competition name
                    <Input
                        required
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                    />
                </label>
                <label className="grid gap-1 text-sm">
                    Category
                    <Input
                        value={form.data.category}
                        onChange={(event) =>
                            form.setData('category', event.target.value)
                        }
                    />
                </label>
                <label className="grid gap-1 text-sm">
                    Minimum rest (minutes)
                    <Input
                        required
                        type="number"
                        min={0}
                        max={1440}
                        value={form.data.minimum_rest_minutes}
                        onChange={(event) =>
                            form.setData(
                                'minimum_rest_minutes',
                                event.target.value,
                            )
                        }
                    />
                </label>
                <label className="flex gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={form.data.is_medal_event}
                        onChange={(event) =>
                            form.setData('is_medal_event', event.target.checked)
                        }
                    />
                    Medal event
                </label>
                <label className="flex gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={form.data.allow_back_to_back}
                        onChange={(event) =>
                            form.setData(
                                'allow_back_to_back',
                                event.target.checked,
                            )
                        }
                    />
                    Allow back-to-back fixtures
                </label>
                <label className="flex gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={form.data.allow_same_day_multiple_matches}
                        onChange={(event) =>
                            form.setData(
                                'allow_same_day_multiple_matches',
                                event.target.checked,
                            )
                        }
                    />
                    Allow teams to play multiple fixtures on the same day
                </label>
                <FormErrors errors={form.errors} />
                <Button disabled={form.processing}>Save settings</Button>
            </form>
        </Panel>
    );
}
