import { useState } from 'react';
import { DataTable, textColumn } from '@/components/scoreup/data-table';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { Head, router } from '@inertiajs/react';
import { MedalTable, Panel, SelectField } from '@/components/tournament/ui';
import type { Award, Edition, MedalRow } from '@/types/tournament';

export default function AdminMedals({
    edition,
    editions,
    rows,
    awards,
}: {
    edition: Edition | null;
    editions: Edition[];
    rows: MedalRow[];
    awards: Award[];
}) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>();
    const reportError = () => {
        setError(
            'Could not load medal standings. Select an edition to try again.',
        );
        return false;
    };
    return (
        <div className="space-y-6">
            <Head title="Medal Table" />

            <div className="flex flex-wrap justify-between gap-4">
                <StaffPageHeader description="Review official team medal standings and competition awards." />
                <SelectField
                    label="Games edition"
                    value={edition?.id ?? ''}
                    onChange={(event) =>
                        router.get(
                            '/admin/medals',
                            { edition: event.target.value },
                            {
                                preserveState: true,
                                onStart: () => {
                                    setLoading(true);
                                    setError(undefined);
                                },
                                onFinish: () => setLoading(false),
                                onNetworkError: reportError,
                                onHttpException: reportError,
                            },
                        )
                    }
                >
                    {!edition && <option value="">Select an edition</option>}
                    {editions.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.name} ({item.year})
                        </option>
                    ))}
                </SelectField>
            </div>
            <MedalTable rows={rows} loading={loading} error={error} />
            <Panel title="Official awards">
                <DataTable<Award>
                    name="Official awards"
                    rows={awards}
                    rowId={(row) => row.sport + row.competition + row.position}
                    empty="No official awards for this edition."
                    loading={loading}
                    error={error}
                    filters={[{ label: 'Sport', value: (row) => row.sport }]}
                    columns={[
                        textColumn('Competition', (row) => row.competition, {
                            heading: true,
                        }),
                        textColumn('Sport', (row) => row.sport),
                        textColumn('Medal', (row) => row.position, {
                            cell: (row) =>
                                ['Gold', 'Silver', 'Bronze'][row.position - 1],
                        }),
                        textColumn('Team', (row) => row.team),
                    ]}
                />
            </Panel>
        </div>
    );
}
