import { Eye, EyeOff } from 'lucide-react';
import {
    DataTable,
    TableAction,
    TableBadge,
    TableDelete,
    textColumn,
} from '@/components/scoreup/data-table';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Edition = { id: string; name: string; year: number };
type Announcement = {
    id: string;
    title: string;
    body: string;
    is_published: boolean;
    priority: string;
};

export default function Announcements({
    editions,
    announcements,
}: {
    editions: Edition[];
    announcements: Announcement[];
}) {
    const form = useForm({
        games_edition_id: editions[0]?.id ?? '',
        title: '',
        body: '',
        priority: 'normal',
        starts_at: '',
        expires_at: '',
        is_published: false,
    });

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/admin/announcements', {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    }

    return (
        <div className="space-y-6">
            <Head title="Announcements" />
            <StaffPageHeader description="Publish official notices and competition updates." />
            <div className="grid gap-5">
                <div className="min-w-0">
                    <DataTable<Announcement>
                        name="Announcements"
                        rows={announcements}
                        rowId={(row) => row.id}
                        empty="No announcements yet."
                        filters={[
                            {
                                label: 'Visibility',
                                value: (row) =>
                                    row.is_published ? 'published' : 'draft',
                            },
                            { label: 'Priority', value: (row) => row.priority },
                        ]}
                        columns={[
                            textColumn('Title', (row) => row.title, {
                                heading: true,
                            }),
                            textColumn('Priority', (row) => row.priority, {
                                cell: (row) => (
                                    <TableBadge value={row.priority} />
                                ),
                            }),
                            textColumn(
                                'Status',
                                (row) =>
                                    row.is_published ? 'Published' : 'Draft',
                                {
                                    cell: (row) => (
                                        <TableBadge
                                            value={
                                                row.is_published
                                                    ? 'published'
                                                    : 'draft'
                                            }
                                        />
                                    ),
                                },
                            ),
                            textColumn('Notice', (row) => row.body, {
                                cell: (row) => (
                                    <p className="scoreup-table-copy">
                                        {row.body}
                                    </p>
                                ),
                            }),
                            {
                                id: 'actions',
                                label: 'Actions',
                                align: 'end',
                                cell: (row) => (
                                    <div className="scoreup-table-actions">
                                        <TableAction
                                            label={
                                                row.is_published
                                                    ? 'Unpublish announcement'
                                                    : 'Publish announcement'
                                            }
                                            icon={
                                                row.is_published ? EyeOff : Eye
                                            }
                                            onClick={() =>
                                                router.patch(
                                                    '/admin/announcements/' +
                                                        row.id,
                                                    {
                                                        is_published:
                                                            !row.is_published,
                                                    },
                                                    { preserveScroll: true },
                                                )
                                            }
                                        />
                                        <TableDelete
                                            label="Delete announcement"
                                            question={
                                                'Permanently delete “' +
                                                row.title +
                                                '”?'
                                            }
                                            onConfirm={() =>
                                                router.delete(
                                                    '/admin/announcements/' +
                                                        row.id,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        />
                                    </div>
                                ),
                            },
                        ]}
                    />
                </div>
                {editions.length > 0 ? (
                    <form
                        onSubmit={save}
                        className="scoreup-form-grid scoreup-staff-card p-5 sm:p-6"
                    >
                        <h2 className="text-xl font-black text-[#111827]">
                            New announcement
                        </h2>
                        <label className="block space-y-1">
                            Games edition
                            <select
                                className="block w-full rounded-md border bg-background p-2"
                                value={form.data.games_edition_id}
                                onChange={(event) =>
                                    form.setData(
                                        'games_edition_id',
                                        event.target.value,
                                    )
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
                            Title
                            <Input
                                required
                                value={form.data.title}
                                onChange={(event) =>
                                    form.setData('title', event.target.value)
                                }
                            />
                        </label>
                        <label className="block space-y-1">
                            Message
                            <textarea
                                required
                                className="block w-full rounded-md border bg-background p-2"
                                value={form.data.body}
                                onChange={(event) =>
                                    form.setData('body', event.target.value)
                                }
                            />
                        </label>
                        <label className="block space-y-1">
                            Priority
                            <select
                                className="block w-full rounded-md border bg-background p-2"
                                value={form.data.priority}
                                onChange={(event) =>
                                    form.setData('priority', event.target.value)
                                }
                            >
                                <option value="normal">Normal</option>
                                <option value="important">Important</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </label>
                        <label className="block space-y-1">
                            Starts at (Malaysia time)
                            <Input
                                type="datetime-local"
                                value={form.data.starts_at}
                                onChange={(event) =>
                                    form.setData(
                                        'starts_at',
                                        event.target.value,
                                    )
                                }
                            />
                        </label>
                        <label className="block space-y-1">
                            Expires at (Malaysia time)
                            <Input
                                type="datetime-local"
                                value={form.data.expires_at}
                                onChange={(event) =>
                                    form.setData(
                                        'expires_at',
                                        event.target.value,
                                    )
                                }
                            />
                        </label>
                        <label className="flex gap-2">
                            <input
                                type="checkbox"
                                checked={form.data.is_published}
                                onChange={(event) =>
                                    form.setData(
                                        'is_published',
                                        event.target.checked,
                                    )
                                }
                            />
                            Publish
                        </label>
                        {Object.keys(form.errors).length > 0 && (
                            <ul
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {Object.entries(form.errors).map(
                                    ([field, error]) => (
                                        <li key={field}>{error}</li>
                                    ),
                                )}
                            </ul>
                        )}
                        <Button disabled={form.processing}>
                            Save announcement
                        </Button>
                    </form>
                ) : (
                    <Link href="/admin/editions" className="text-sm underline">
                        Create a games edition to add announcements.
                    </Link>
                )}
            </div>
        </div>
    );
}
