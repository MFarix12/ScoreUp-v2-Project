import { Eye, EyeOff } from 'lucide-react';
import {
    DataTable,
    TableAction,
    TableBadge,
    TableDelete,
    textColumn,
} from '@/components/scoreup/data-table';
import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { StaffPanel } from '@/components/scoreup/staff-panel';
import { FormErrors, SelectField } from '@/components/tournament/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Edition, Option, Sport } from '@/types/tournament';

type Rule = {
    id: string;
    title: string;
    content: string;
    sort_order: number;
    is_published: boolean;
    edition: string;
    sport: string | null;
    competition: string | null;
};
type Props = {
    rules: Rule[];
    editions: Edition[];
    sports: Sport[];
    competitions: (Option & { sport_id: string })[];
};

export default function Rules({
    rules,
    editions,
    sports,
    competitions,
}: Props) {
    const form = useForm({
        games_edition_id: editions[0]?.id ?? '',
        sport_id: '',
        competition_id: '',
        title: '',
        content: '',
        sort_order: '0',
        is_published: false,
    });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/admin/rules', {
            preserveScroll: true,
            onSuccess: () =>
                form.reset('title', 'content', 'sort_order', 'is_published'),
        });
    }

    return (
        <div className="space-y-6">
            <Head title="Rules" />
            <StaffPageHeader description="Publish rules for an edition, a sport or an individual competition." />
            <div className="grid gap-5">
                <StaffPanel title="Rules list">
                    <DataTable<Rule>
                        name="Competition rules"
                        rows={rules}
                        rowId={(row) => row.id}
                        empty="No competition rules yet."
                        filters={[
                            {
                                label: 'Visibility',
                                value: (row) =>
                                    row.is_published ? 'published' : 'draft',
                            },
                            {
                                label: 'Games edition',
                                value: (row) => row.edition,
                            },
                            { label: 'Sport', value: (row) => row.sport },
                        ]}
                        columns={[
                            textColumn('Title', (row) => row.title, {
                                heading: true,
                            }),
                            textColumn('Scope', (row) =>
                                [row.edition, row.sport, row.competition]
                                    .filter(Boolean)
                                    .join(' · '),
                            ),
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
                            textColumn('Rule', (row) => row.content, {
                                cell: (row) => (
                                    <p className="scoreup-table-copy">
                                        {row.content}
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
                                                    ? 'Unpublish rule'
                                                    : 'Publish rule'
                                            }
                                            icon={
                                                row.is_published ? EyeOff : Eye
                                            }
                                            onClick={() =>
                                                router.patch(
                                                    '/admin/rules/' + row.id,
                                                    {
                                                        is_published:
                                                            !row.is_published,
                                                    },
                                                    { preserveScroll: true },
                                                )
                                            }
                                        />
                                        <TableDelete
                                            label="Delete rule"
                                            question={
                                                'Permanently delete “' +
                                                row.title +
                                                '”?'
                                            }
                                            onConfirm={() =>
                                                router.delete(
                                                    '/admin/rules/' + row.id,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        />
                                    </div>
                                ),
                            },
                        ]}
                    />
                </StaffPanel>
                <StaffPanel title="Add Rule">
                    {editions.length ? (
                        <form className="scoreup-form-grid" onSubmit={save}>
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
                            <label className="grid gap-1 text-sm font-bold">
                                Title
                                <Input
                                    required
                                    maxLength={255}
                                    value={form.data.title}
                                    onChange={(event) =>
                                        form.setData(
                                            'title',
                                            event.target.value,
                                        )
                                    }
                                />
                            </label>
                            <label className="grid gap-1 text-sm font-bold">
                                Rule text
                                <textarea
                                    required
                                    rows={5}
                                    maxLength={20000}
                                    className="rounded-xl border border-slate-300 p-3 font-normal"
                                    value={form.data.content}
                                    onChange={(event) =>
                                        form.setData(
                                            'content',
                                            event.target.value,
                                        )
                                    }
                                />
                            </label>
                            <label className="grid gap-1 text-sm font-bold">
                                Sort order
                                <Input
                                    required
                                    type="number"
                                    min={-10000}
                                    max={10000}
                                    value={form.data.sort_order}
                                    onChange={(event) =>
                                        form.setData(
                                            'sort_order',
                                            event.target.value,
                                        )
                                    }
                                />
                            </label>
                            <label className="flex gap-2 text-sm">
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
                                Publish this rule
                            </label>
                            <FormErrors errors={form.errors} />
                            <Button disabled={form.processing}>
                                Save rule
                            </Button>
                        </form>
                    ) : (
                        <p className="text-sm text-slate-500">
                            Create a games edition before adding rules.
                        </p>
                    )}
                </StaffPanel>
            </div>
        </div>
    );
}
