import {
    DataTable,
    TableBadge,
    textColumn,
} from '@/components/scoreup/data-table';
import { Head, Link } from '@inertiajs/react';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { Button } from '@/components/ui/button';
import { malaysiaTime } from '@/components/tournament/ui';

type Result = {
    id: string;
    home: string;
    away: string;
    competition: string;
    sport: string;
    match_code: string;
    home_score: number;
    away_score: number;
    result_status: string;
    submitted_at: string;
    notes: string | null;
    review_reason: string | null;
};

export default function TechnicianHistory({ results }: { results: Result[] }) {
    return (
        <div className="space-y-6">
            <Head title="Result History" />
            <StaffPageHeader
                description="Track every result you have submitted and its current validation status."
                action={
                    <Button asChild>
                        <Link href="/technician/matches">View Matches</Link>
                    </Button>
                }
            />
            <DataTable<Result>
                name="My submitted results"
                rows={results}
                rowId={(row) => row.id}
                empty="No submitted results yet."
                emptyAction={
                    <Link className="underline" href="/technician/matches">
                        View assigned matches
                    </Link>
                }
                filters={[
                    { label: 'Sport', value: (row) => row.sport },
                    {
                        label: 'Result status',
                        value: (row) => row.result_status,
                    },
                ]}
                columns={[
                    textColumn(
                        'Match',
                        (row) => [row.match_code, row.home, row.away].join(' '),
                        {
                            heading: true,
                            cell: (row) => (
                                <>
                                    {row.home}{' '}
                                    <span className="whitespace-nowrap">
                                        {row.home_score}–{row.away_score}
                                    </span>{' '}
                                    {row.away}
                                    <small className="block">
                                        {row.match_code}
                                    </small>
                                </>
                            ),
                        },
                    ),
                    textColumn('Sport', (row) => row.sport),
                    textColumn('Competition', (row) => row.competition),
                    textColumn('Status', (row) => row.result_status, {
                        cell: (row) => <TableBadge value={row.result_status} />,
                    }),
                    textColumn('Submitted', (row) => row.submitted_at, {
                        cell: (row) => malaysiaTime(row.submitted_at),
                    }),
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
                    textColumn('Review reason', (row) => row.review_reason, {
                        cell: (row) =>
                            row.review_reason ? (
                                <p className="scoreup-table-copy">
                                    {row.review_reason}
                                </p>
                            ) : (
                                '–'
                            ),
                    }),
                ]}
            />
        </div>
    );
}
