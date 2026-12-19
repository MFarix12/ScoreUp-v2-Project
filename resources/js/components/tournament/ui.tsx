import {
    DataTable,
    numberColumn,
    TableBadge,
    textColumn,
} from '@/components/scoreup/data-table';
import type { ComponentProps, ReactNode } from 'react';
import { StaffCard } from '@/components/scoreup/staff-card';
import type {
    Fixture,
    GroupRow,
    Placement,
    MedalRow,
} from '@/types/tournament';

export function FormErrors({ errors }: { errors: object }) {
    const messages = [
        ...new Set(
            Object.values(errors).filter(
                (value): value is string => typeof value === 'string',
            ),
        ),
    ];
    return messages.length ? (
        <ul
            role="alert"
            className="space-y-1 text-sm font-medium text-destructive"
        >
            {messages.map((message) => (
                <li key={message}>{message}</li>
            ))}
        </ul>
    ) : null;
}

export function SelectField({
    label,
    children,
    ...props
}: ComponentProps<'select'> & { label: string }) {
    return (
        <label className="grid gap-1 text-sm">
            {label}
            <select
                {...props}
                className="min-h-9 w-full rounded-md border border-input bg-background px-2 py-1 text-foreground"
            >
                {children}
            </select>
        </label>
    );
}

export function Panel({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <StaffCard className="space-y-4 p-4 sm:p-5">
            <h2 className="scoreup-type-card-title">{title}</h2>
            {children}
        </StaffCard>
    );
}

export function formatStatus(value: string) {
    return value
        .replaceAll('_', ' ')
        .replace(/^[a-z]/, (letter) => letter.toUpperCase());
}

const formatTime = new Intl.DateTimeFormat('en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    dateStyle: 'medium',
    timeStyle: 'short',
});
const localDateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
});

function utcDate(value: string) {
    return new Date(
        value.includes('T') ? value : value.replace(' ', 'T') + 'Z',
    );
}

export function malaysiaTime(value: string | null) {
    return value ? formatTime.format(utcDate(value)) : 'Time to be confirmed';
}

export function malaysiaInput(value: string | null) {
    if (!value) return '';
    const parts = Object.fromEntries(
        localDateParts
            .formatToParts(utcDate(value))
            .map(({ type, value }) => [type, value]),
    );
    return (
        parts.year +
        '-' +
        parts.month +
        '-' +
        parts.day +
        'T' +
        parts.hour +
        ':' +
        parts.minute
    );
}

export function FixtureSummary({ fixture }: { fixture: Fixture }) {
    return (
        <div className="space-y-2">
            <div className="flex flex-wrap justify-between gap-2 text-xs font-medium text-muted-foreground">
                <span>
                    {fixture.match_code}
                    {fixture.group_code ? ' · Group ' + fixture.group_code : ''}
                </span>
                <span>
                    {fixture.result_status
                        ? formatStatus(fixture.result_status)
                        : fixture.schedule_status
                          ? formatStatus(fixture.schedule_status)
                          : 'Unscheduled'}
                </span>
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 font-semibold">
                <span>{fixture.home_team ?? 'To be determined'}</span>
                <span className="scoreup-type-number">
                    {fixture.home_score ?? '–'}
                </span>
                <span>{fixture.away_team ?? 'To be determined'}</span>
                <span className="scoreup-type-number">
                    {fixture.away_score ?? '–'}
                </span>
            </div>
            <div className="text-xs text-muted-foreground">
                {malaysiaTime(fixture.scheduled_start)}
                {fixture.venue ? ' · ' + fixture.venue : ''}
            </div>
        </div>
    );
}

export function GroupTable({
    rows,
    name = 'Group standings',
}: {
    rows: GroupRow[];
    name?: string;
}) {
    return (
        <DataTable<GroupRow>
            name={name}
            rows={rows}
            rowId={(row) => row.id}
            empty="No official standings yet."
            columns={[
                numberColumn('Pos.', (row) => row.position),
                textColumn('Team', (row) => row.team, { heading: true }),
                numberColumn('P', (row) => row.played),
                numberColumn('W', (row) => row.wins),
                numberColumn('D', (row) => row.draws),
                numberColumn('L', (row) => row.losses),
                numberColumn('For', (row) => row.goals_for),
                numberColumn('Against', (row) => row.goals_against),
                numberColumn('GD', (row) => row.goal_difference),
                numberColumn('Pts', (row) => row.points, true),
                textColumn(
                    'Qualification',
                    (row) =>
                        row.tie_break_required
                            ? 'tie_break_required'
                            : row.is_qualified
                              ? 'qualified'
                              : null,
                    {
                        cell: (row) =>
                            row.tie_break_required ? (
                                <TableBadge value="tie_break_required" />
                            ) : row.is_qualified ? (
                                <TableBadge value="qualified" />
                            ) : (
                                '–'
                            ),
                    },
                ),
            ]}
        />
    );
}

export function Placements({ rows }: { rows: Placement[] }) {
    return (
        <DataTable<Placement>
            name="Final placements"
            rows={rows}
            rowId={(row) => row.position}
            empty="No final placements yet."
            columns={[
                numberColumn('Position', (row) => row.position, true),
                textColumn('Team', (row) => row.team, { heading: true }),
            ]}
        />
    );
}

export function MedalTable({
    rows,
    loading,
    error,
}: {
    rows: MedalRow[];
    loading?: boolean;
    error?: string;
}) {
    return (
        <DataTable<MedalRow & { position: number }>
            name="Medal standings"
            rows={rows.map((row, index) => ({ ...row, position: index + 1 }))}
            rowId={(row) => row.id}
            highlight={(row) => row.position <= 3}
            empty="No completed medal events for this edition."
            loading={loading}
            error={error}
            columns={[
                numberColumn('Rank', (row) => row.position, true),
                textColumn('Team', (row) => row.name, {
                    heading: true,
                    cell: (row) => (
                        <span className="flex items-center gap-2">
                            {row.logo && (
                                <img
                                    src={row.logo}
                                    alt=""
                                    className="size-8 shrink-0 object-contain"
                                />
                            )}
                            {row.name}
                        </span>
                    ),
                }),
                numberColumn('Gold', (row) => row.gold),
                numberColumn('Silver', (row) => row.silver),
                numberColumn('Bronze', (row) => row.bronze),
                numberColumn('Total', (row) => row.total, true),
            ]}
        />
    );
}
