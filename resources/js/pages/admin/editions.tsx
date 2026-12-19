import { Pencil } from 'lucide-react';
import {
    DataTable,
    numberColumn,
    TableAction,
    TableBadge,
    textColumn,
} from '@/components/scoreup/data-table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type EditionFields = {
    name: string;
    year: string;
    start_date: string;
    end_date: string;
    status: string;
    is_active: boolean;
    is_public: boolean;
};

type Edition = Omit<EditionFields, 'year'> & { id: string; year: number };

export default function Editions({ editions }: { editions: Edition[] }) {
    const [editing, setEditing] = useState<Edition>();
    const [formOpen, setFormOpen] = useState(false);
    const [formKey, setFormKey] = useState(0);

    function edit(edition?: Edition) {
        setEditing(edition);
        setFormOpen(true);
        setFormKey((value) => value + 1);
    }

    return (
        <div className="space-y-6">
            <Head title="Games Editions" />
            <StaffPageHeader description="Manage games editions and choose the current public competition season." />
            <DataTable<Edition>
                name="Games editions"
                rows={editions}
                rowId={(row) => row.id}
                empty="No games editions yet."
                selected={(row) => row.id === editing?.id && formOpen}
                emptyAction={
                    <Button onClick={() => edit()}>Add edition</Button>
                }
                filters={[
                    { label: 'Status', value: (row) => row.status },
                    {
                        label: 'Visibility',
                        value: (row) => (row.is_public ? 'public' : 'private'),
                    },
                ]}
                columns={[
                    textColumn('Edition', (row) => row.name, { heading: true }),
                    numberColumn('Year', (row) => row.year),
                    textColumn('Status', (row) => row.status, {
                        cell: (row) => <TableBadge value={row.status} />,
                    }),
                    textColumn(
                        'Visibility',
                        (row) => (row.is_public ? 'Public' : 'Private'),
                        {
                            cell: (row) => (
                                <TableBadge
                                    value={row.is_public ? 'public' : 'private'}
                                />
                            ),
                        },
                    ),
                    {
                        id: 'actions',
                        label: 'Actions',
                        align: 'end',
                        cell: (row) => (
                            <TableAction
                                label={'Edit ' + row.name}
                                icon={Pencil}
                                onClick={() => edit(row)}
                            />
                        ),
                    },
                ]}
            />
            {editions.length > 0 && (
                <Button onClick={() => edit()}>Add edition</Button>
            )}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
                    <DialogTitle>
                        {editing ? 'Edit games edition' : 'Add games edition'}
                    </DialogTitle>
                    <DialogDescription>
                        Set the season dates, status and public visibility.
                    </DialogDescription>
                    <EditionForm
                        key={formKey}
                        edition={editing}
                        clear={() => setFormOpen(false)}
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}

function EditionForm({
    edition,
    clear,
}: {
    edition?: Edition;
    clear: () => void;
}) {
    const { data, setData, errors, processing, submit } =
        useForm<EditionFields>({
            name: edition?.name ?? '',
            year: String(edition?.year ?? new Date().getFullYear()),
            start_date: edition?.start_date ?? '',
            end_date: edition?.end_date ?? '',
            status: edition?.status ?? 'draft',
            is_active: edition?.is_active ?? false,
            is_public: edition?.is_public ?? false,
        });

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        submit(
            edition ? 'patch' : 'post',
            edition ? '/admin/editions/' + edition.id : '/admin/editions',
            {
                preserveScroll: true,
                onSuccess: clear,
            },
        );
    }

    return (
        <form
            onSubmit={save}
            className="grid min-w-0 gap-4 sm:grid-cols-2 [&>label:has(textarea)]:col-span-full [&>div]:col-span-full"
        >
            <label className="block space-y-1">
                Name
                <Input
                    required
                    value={data.name}
                    onChange={(event) => setData('name', event.target.value)}
                />
            </label>
            <label className="block space-y-1">
                Year
                <Input
                    required
                    type="number"
                    min={1900}
                    max={2200}
                    value={data.year}
                    onChange={(event) => setData('year', event.target.value)}
                />
            </label>
            <label className="block space-y-1">
                Start date
                <Input
                    required
                    type="date"
                    value={data.start_date}
                    onChange={(event) =>
                        setData('start_date', event.target.value)
                    }
                />
            </label>
            <label className="block space-y-1">
                End date
                <Input
                    required
                    type="date"
                    min={data.start_date}
                    value={data.end_date}
                    onChange={(event) =>
                        setData('end_date', event.target.value)
                    }
                />
            </label>
            <label className="block space-y-1">
                Status
                <select
                    className="block w-full rounded-md border bg-background p-2"
                    value={data.status}
                    onChange={(event) => setData('status', event.target.value)}
                >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="archived">Archived</option>
                </select>
            </label>
            <label className="flex gap-2">
                <input
                    type="checkbox"
                    checked={data.is_active}
                    onChange={(event) =>
                        setData('is_active', event.target.checked)
                    }
                />
                Current edition
            </label>
            <label className="flex gap-2">
                <input
                    type="checkbox"
                    checked={data.is_public}
                    onChange={(event) =>
                        setData('is_public', event.target.checked)
                    }
                />
                Public
            </label>
            {Object.keys(errors).length > 0 && (
                <ul role="alert" className="text-sm text-destructive">
                    {Object.entries(errors).map(([field, error]) => (
                        <li key={field}>{error}</li>
                    ))}
                </ul>
            )}
            <div className="scoreup-form-actions">
                <Button disabled={processing}>Save edition</Button>
                {edition && (
                    <Button variant="outline" type="button" onClick={clear}>
                        Cancel
                    </Button>
                )}
            </div>
        </form>
    );
}
