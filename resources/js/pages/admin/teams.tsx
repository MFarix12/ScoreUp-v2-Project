import { Pencil } from 'lucide-react';
import {
    DataTable,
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
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Edition = { id: string; name: string; year: number };
type Team = {
    id: string;
    name: string;
    short_name: string | null;
    code: string;
    description: string | null;
    status: string;
    games_edition_id: string;
    logo_url: string | null;
};

export default function Teams({
    editions,
    teams,
}: {
    editions: Edition[];
    teams: Team[];
}) {
    const [editing, setEditing] = useState<Team>();
    const [formOpen, setFormOpen] = useState(false);
    const editionName = (id: string) =>
        editions.find((edition) => edition.id === id)?.name;
    const [formKey, setFormKey] = useState(0);

    function edit(team?: Team) {
        setEditing(team);
        setFormOpen(true);
        setFormKey((value) => value + 1);
    }

    return (
        <div className="space-y-6">
            <Head title="Teams" />
            <StaffPageHeader description="Manage participating SuperUPSI Games teams." />
            <DataTable<Team>
                name="Teams"
                rows={teams}
                rowId={(row) => row.id}
                empty="No teams yet."
                selected={(row) => row.id === editing?.id && formOpen}
                emptyAction={
                    editions.length > 0 && (
                        <Button onClick={() => edit()}>Add team</Button>
                    )
                }
                filters={[
                    {
                        label: 'Games edition',
                        value: (row) => editionName(row.games_edition_id),
                        format: (value) => value,
                    },
                    { label: 'Status', value: (row) => row.status },
                ]}
                columns={[
                    textColumn('Team', (row) => row.name, {
                        heading: true,
                        cell: (row) => (
                            <span className="flex items-center gap-2">
                                {row.logo_url && (
                                    <img
                                        src={row.logo_url}
                                        alt=""
                                        className="size-9 shrink-0 rounded object-contain"
                                    />
                                )}
                                {row.name}
                            </span>
                        ),
                    }),
                    textColumn('Code', (row) => row.code),
                    textColumn('Games edition', (row) =>
                        editionName(row.games_edition_id),
                    ),
                    textColumn('Status', (row) => row.status, {
                        cell: (row) => <TableBadge value={row.status} />,
                    }),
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
            {editions.length === 0 && (
                <Link href="/admin/editions" className="text-sm underline">
                    Create a games edition to add teams.
                </Link>
            )}
            {editions.length > 0 && teams.length > 0 && (
                <Button onClick={() => edit()}>Add team</Button>
            )}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
                    <DialogTitle>
                        {editing ? 'Edit team' : 'Add team'}
                    </DialogTitle>
                    <DialogDescription>
                        Manage the team details and logo for its games edition.
                    </DialogDescription>
                    <TeamForm
                        key={formKey}
                        team={editing}
                        editions={editions}
                        clear={() => setFormOpen(false)}
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}

function TeamForm({
    team,
    editions,
    clear,
}: {
    team?: Team;
    editions: Edition[];
    clear: () => void;
}) {
    const { data, setData, errors, processing, transform, post } = useForm({
        games_edition_id: team?.games_edition_id ?? editions[0]?.id ?? '',
        name: team?.name ?? '',
        short_name: team?.short_name ?? '',
        code: team?.code ?? '',
        description: team?.description ?? '',
        status: team?.status ?? 'active',
        logo: null as File | null,
        remove_logo: false,
    });

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        transform((values) =>
            team ? { ...values, _method: 'patch' } : values,
        );
        post(team ? '/admin/teams/' + team.id : '/admin/teams', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: clear,
        });
    }

    return (
        <form
            onSubmit={save}
            className="grid min-w-0 gap-4 sm:grid-cols-2 [&>label:has(textarea)]:col-span-full [&>div]:col-span-full"
        >
            <label className="block space-y-1">
                Games edition
                <select
                    required
                    className="block w-full rounded-md border bg-background p-2"
                    value={data.games_edition_id}
                    onChange={(event) =>
                        setData('games_edition_id', event.target.value)
                    }
                >
                    {editions.map((edition) => (
                        <option key={edition.id} value={edition.id}>
                            {edition.name} ({edition.year})
                        </option>
                    ))}
                </select>
            </label>
            <label className="block space-y-1">
                Team name
                <Input
                    required
                    maxLength={255}
                    value={data.name}
                    onChange={(event) => setData('name', event.target.value)}
                />
            </label>
            <label className="block space-y-1">
                Short name
                <Input
                    maxLength={255}
                    value={data.short_name}
                    onChange={(event) =>
                        setData('short_name', event.target.value)
                    }
                />
            </label>
            <label className="block space-y-1">
                Code
                <Input
                    required
                    maxLength={32}
                    value={data.code}
                    onChange={(event) => setData('code', event.target.value)}
                />
            </label>
            <label className="block space-y-1">
                Description
                <textarea
                    className="block w-full rounded-md border bg-background p-2"
                    value={data.description}
                    onChange={(event) =>
                        setData('description', event.target.value)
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
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="withdrawn">Withdrawn</option>
                </select>
            </label>
            <label className="block space-y-1">
                Team logo
                <Input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) =>
                        setData('logo', event.target.files?.[0] ?? null)
                    }
                />
            </label>
            {team?.logo_url && (
                <label className="flex gap-2">
                    <input
                        type="checkbox"
                        checked={data.remove_logo}
                        onChange={(event) =>
                            setData('remove_logo', event.target.checked)
                        }
                    />
                    Remove current logo
                </label>
            )}
            {Object.keys(errors).length > 0 && (
                <ul role="alert" className="text-sm text-destructive">
                    {Object.entries(errors).map(([field, error]) => (
                        <li key={field}>{error}</li>
                    ))}
                </ul>
            )}
            <div className="scoreup-form-actions">
                <Button disabled={processing}>Save team</Button>
                {team && (
                    <Button variant="outline" type="button" onClick={clear}>
                        Cancel
                    </Button>
                )}
            </div>
        </form>
    );
}
