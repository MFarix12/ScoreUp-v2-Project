import {
    DataTable,
    TableDelete,
    textColumn,
} from '@/components/scoreup/data-table';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { FormErrors, Panel, SelectField } from '@/components/tournament/ui';
import type { Competition, Edition, Sport } from '@/types/tournament';

type Technician = { id: number; name: string; email: string };
type Assignment = {
    id: string;
    technician: string;
    edition: string;
    sport: string | null;
    competition: string | null;
    can_enter_results: boolean | number;
    can_submit_results: boolean | number;
    can_manage_schedule: boolean | number;
};
type Props = {
    technicians: Technician[];
    editions: Edition[];
    sports: Sport[];
    competitions: Competition[];
    assignments: Assignment[];
};

export default function Assignments({
    technicians,
    editions,
    sports,
    competitions,
    assignments,
}: Props) {
    const form = useForm({
        user_id: technicians[0]?.id ?? '',
        games_edition_id: editions[0]?.id ?? '',
        sport_id: '',
        competition_id: '',
        can_enter_results: true,
        can_submit_results: true,
        can_manage_schedule: false,
    });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/admin/technician-assignments', { preserveScroll: true });
    }

    return (
        <div className="space-y-6">
            <Head title="Users and Technician Assignments" />

            <StaffPageHeader description="Manage competition access for Sports Technicians." />
            <div className="grid gap-5">
                <Panel title="Current assignments">
                    <DataTable<Assignment>
                        name="Current assignments"
                        rows={assignments}
                        rowId={(row) => row.id}
                        empty="No technician assignments yet."
                        filters={[
                            {
                                label: 'Games edition',
                                value: (row) => row.edition,
                            },
                            { label: 'Sport', value: (row) => row.sport },
                        ]}
                        columns={[
                            textColumn('Technician', (row) => row.technician, {
                                heading: true,
                            }),
                            textColumn('Games edition', (row) => row.edition),
                            textColumn('Sport', (row) => row.sport),
                            textColumn('Competition', (row) => row.competition),
                            textColumn(
                                'Permissions',
                                (row) =>
                                    [
                                        row.can_enter_results &&
                                            'Enter results',
                                        row.can_submit_results &&
                                            'Submit results',
                                        row.can_manage_schedule &&
                                            'Manage schedules',
                                    ]
                                        .filter(Boolean)
                                        .join(', ') || 'View only',
                            ),
                            {
                                id: 'actions',
                                label: 'Actions',
                                align: 'end',
                                cell: (row) => (
                                    <TableDelete
                                        label="Revoke assignment"
                                        question={
                                            'Revoke this technician assignment for ' +
                                            row.technician +
                                            '?'
                                        }
                                        onConfirm={() =>
                                            router.delete(
                                                '/admin/technician-assignments/' +
                                                    row.id,
                                                { preserveScroll: true },
                                            )
                                        }
                                    />
                                ),
                            },
                        ]}
                    />
                </Panel>
                <Panel title="Grant or update access">
                    {technicians.length === 0 || editions.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            A staff technician account and a games edition are
                            required.
                        </p>
                    ) : (
                        <form className="scoreup-form-grid" onSubmit={save}>
                            <SelectField
                                label="Technician"
                                value={form.data.user_id}
                                onChange={(event) =>
                                    form.setData(
                                        'user_id',
                                        Number(event.target.value),
                                    )
                                }
                            >
                                {technicians.map((technician) => (
                                    <option
                                        key={technician.id}
                                        value={technician.id}
                                    >
                                        {technician.name} ({technician.email})
                                    </option>
                                ))}
                            </SelectField>
                            <SelectField
                                label="Games edition"
                                value={form.data.games_edition_id}
                                onChange={(event) =>
                                    form.setData({
                                        ...form.data,
                                        games_edition_id: event.target.value,
                                        sport_id: '',
                                        competition_id: '',
                                    })
                                }
                            >
                                {editions.map((edition) => (
                                    <option key={edition.id} value={edition.id}>
                                        {edition.name} ({edition.year})
                                    </option>
                                ))}
                            </SelectField>
                            <SelectField
                                label="Sport"
                                value={form.data.sport_id}
                                onChange={(event) =>
                                    form.setData({
                                        ...form.data,
                                        sport_id: event.target.value,
                                        competition_id: '',
                                    })
                                }
                            >
                                <option value="">
                                    All sports in this edition
                                </option>
                                {sports
                                    .filter(
                                        (sport) =>
                                            sport.games_edition_id ===
                                            form.data.games_edition_id,
                                    )
                                    .map((sport) => (
                                        <option key={sport.id} value={sport.id}>
                                            {sport.name}
                                        </option>
                                    ))}
                            </SelectField>
                            {form.data.sport_id && (
                                <SelectField
                                    label="Competition"
                                    value={form.data.competition_id}
                                    onChange={(event) =>
                                        form.setData(
                                            'competition_id',
                                            event.target.value,
                                        )
                                    }
                                >
                                    <option value="">
                                        All competitions in this sport
                                    </option>
                                    {competitions
                                        .filter(
                                            (competition) =>
                                                competition.sport_id ===
                                                form.data.sport_id,
                                        )
                                        .map((competition) => (
                                            <option
                                                key={competition.id}
                                                value={competition.id}
                                            >
                                                {competition.name}
                                            </option>
                                        ))}
                                </SelectField>
                            )}
                            <label className="flex gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={form.data.can_enter_results}
                                    onChange={(event) =>
                                        form.setData({
                                            ...form.data,
                                            can_enter_results:
                                                event.target.checked,
                                            can_submit_results:
                                                event.target.checked &&
                                                form.data.can_submit_results,
                                        })
                                    }
                                />
                                Allow result entry
                            </label>
                            <label className="flex gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    disabled={!form.data.can_enter_results}
                                    checked={form.data.can_submit_results}
                                    onChange={(event) =>
                                        form.setData(
                                            'can_submit_results',
                                            event.target.checked,
                                        )
                                    }
                                />
                                Allow submission for admin review
                            </label>
                            <label className="flex gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={form.data.can_manage_schedule}
                                    onChange={(event) =>
                                        form.setData(
                                            'can_manage_schedule',
                                            event.target.checked,
                                        )
                                    }
                                />
                                Allow scheduling unpublished fixtures
                            </label>
                            <FormErrors errors={form.errors} />
                            <Button disabled={form.processing}>
                                Save assignment
                            </Button>
                        </form>
                    )}
                </Panel>
            </div>
        </div>
    );
}
