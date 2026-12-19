import { ArrowUpRight } from 'lucide-react';
import {
    DataTable,
    numberColumn,
    TableAction,
    TableBadge,
    textColumn,
} from '@/components/scoreup/data-table';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { Head, Link } from '@inertiajs/react';
import type { Competition } from '@/types/tournament';

type Summary = Competition & { fixture_count: number; pending_count: number };

export default function StaffIndex({
    competitions,
    isAdmin,
    title,
}: {
    competitions: Summary[];
    isAdmin: boolean;
    title: string;
}) {
    const workspace = (event: Summary) =>
        '/competitions/' + event.id + '/manage';
    return (
        <div className="space-y-6">
            <Head title={title} />

            <StaffPageHeader
                description={
                    isAdmin
                        ? 'Open a competition to manage fixtures and review results.'
                        : 'View matches and submit results for the competitions assigned to you.'
                }
            />
            <DataTable<Summary>
                name={title}
                rows={competitions}
                rowId={(row) => row.id}
                empty={
                    isAdmin
                        ? 'Create a competition to generate fixtures.'
                        : 'You have no competition assignments.'
                }
                filters={[
                    { label: 'Sport', value: (row) => row.sport_name },
                    { label: 'Status', value: (row) => row.status },
                ]}
                columns={[
                    textColumn('Competition', (row) => row.name, {
                        heading: true,
                        cell: (row) => (
                            <Link
                                className="underline-offset-4 hover:underline"
                                href={workspace(row)}
                            >
                                {row.name}
                            </Link>
                        ),
                    }),
                    textColumn('Sport', (row) => row.sport_name),
                    textColumn('Status', (row) => row.status, {
                        cell: (row) => <TableBadge value={row.status} />,
                    }),
                    numberColumn('Fixtures', (row) => row.fixture_count),
                    numberColumn('Awaiting review', (row) => row.pending_count),
                    {
                        id: 'actions',
                        label: 'Actions',
                        align: 'end',
                        cell: (row) => (
                            <TableAction
                                href={workspace(row)}
                                icon={ArrowUpRight}
                                label={'Open ' + row.name}
                            />
                        ),
                    },
                ]}
            />
        </div>
    );
}
