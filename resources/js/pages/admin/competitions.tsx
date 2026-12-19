import { ArrowUpRight } from 'lucide-react';
import {
    DataTable,
    TableAction,
    TableBadge,
    TableDelete,
    textColumn,
} from '@/components/scoreup/data-table';
import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { Input } from '@/components/ui/input';
import {
    FormErrors,
    formatStatus,
    Panel,
    SelectField,
} from '@/components/tournament/ui';
import type { Competition, Edition, Sport, Venue } from '@/types/tournament';

type Period = {
    id: string;
    venue_id: string;
    available_date: string;
    start_time: string;
    end_time: string;
    availability_status: string;
    reason: string | null;
};

type Section =
    'sports' | 'venues' | 'participants' | 'tournaments' | 'competitions';
type Props = {
    competitions: Competition[];
    editions: Edition[];
    sports: Sport[];
    venues: Venue[];
    availability: Period[];
    section: Section;
};
const views = {
    sports: {
        title: 'Sports',
        description:
            'Manage entries for the sports offered in each games edition.',
    },
    venues: {
        title: 'Venues',
        description: 'Manage competition venues and their availability.',
    },
    participants: {
        title: 'Participants',
        description: 'Open a competition to register and seed its teams.',
    },
    tournaments: {
        title: 'Tournament',
        description:
            'Generate seeded fixtures, follow brackets and review tournament progression.',
    },
    competitions: {
        title: 'Competitions',
        description:
            'Manage tournament formats and medal events for the SuperUPSI Games.',
    },
};

export default function Competitions({
    competitions,
    editions,
    sports,
    venues,
    availability,
    section,
}: Props) {
    const view = views[section];
    const editionName = (id: string) =>
        editions.find((edition) => edition.id === id)?.name;
    const list = section !== 'sports' && section !== 'venues';
    const workspace = (competition: Competition) =>
        '/competitions/' +
        competition.id +
        '/manage' +
        (section === 'participants' ? '?tab=Teams' : '');
    return (
        <div className="space-y-6">
            <Head title={view.title} />
            <StaffPageHeader description={view.description} />
            {list && (
                <Panel title="Competition list">
                    <DataTable<Competition>
                        name="Competitions"
                        rows={competitions}
                        rowId={(row) => row.id}
                        empty="No competitions yet."
                        filters={[
                            { label: 'Sport', value: (row) => row.sport_name },
                            { label: 'Status', value: (row) => row.status },
                            {
                                label: 'Games edition',
                                value: (row) =>
                                    editionName(row.games_edition_id),
                            },
                        ]}
                        columns={[
                            textColumn('Competition', (row) => row.name, {
                                heading: true,
                                cell: (row) => (
                                    <Link
                                        href={workspace(row)}
                                        className="underline-offset-4 hover:underline"
                                    >
                                        {row.name}
                                    </Link>
                                ),
                            }),
                            textColumn('Sport', (row) => row.sport_name),
                            textColumn('Code', (row) => row.code),
                            textColumn('Status', (row) => row.status, {
                                cell: (row) => (
                                    <TableBadge value={row.status} />
                                ),
                            }),
                            {
                                id: 'actions',
                                label: 'Actions',
                                align: 'end',
                                cell: (row) => (
                                    <TableAction
                                        href={workspace(row)}
                                        icon={ArrowUpRight}
                                        label={'Manage ' + row.name}
                                    />
                                ),
                            },
                        ]}
                    />
                </Panel>
            )}
            {editions.length === 0 && (
                <Link
                    href="/admin/editions"
                    className="font-bold text-[#B0000C] underline"
                >
                    Create a games edition to continue.
                </Link>
            )}
            {editions.length > 0 && section === 'sports' && (
                <div className="grid gap-5">
                    <Panel title="Sport list">
                        <DataTable<Sport>
                            name="Sports"
                            rows={sports}
                            rowId={(row) => row.id}
                            empty="No sports added yet."
                            filters={[
                                {
                                    label: 'Games edition',
                                    value: (row) =>
                                        editionName(row.games_edition_id),
                                },
                            ]}
                            columns={[
                                textColumn('Sport', (row) => row.name, {
                                    heading: true,
                                }),
                                textColumn('Code', (row) => row.code),
                                textColumn('Games edition', (row) =>
                                    editionName(row.games_edition_id),
                                ),
                            ]}
                        />
                    </Panel>
                    <SportForm editions={editions} />
                </div>
            )}
            {editions.length > 0 && section === 'venues' && (
                <div className="grid gap-5">
                    <Panel title="Venue list">
                        <DataTable<Venue>
                            name="Venues"
                            rows={venues}
                            rowId={(row) => row.id}
                            empty="No venues added yet."
                            filters={[
                                {
                                    label: 'Games edition',
                                    value: (row) =>
                                        editionName(row.games_edition_id),
                                },
                            ]}
                            columns={[
                                textColumn('Venue', (row) => row.name, {
                                    heading: true,
                                }),

                                textColumn('Games edition', (row) =>
                                    editionName(row.games_edition_id),
                                ),
                            ]}
                        />
                    </Panel>
                    <VenueForm editions={editions} />
                    {venues.length > 0 && (
                        <AvailabilityForm
                            venues={venues}
                            availability={availability}
                        />
                    )}
                </div>
            )}
            {section === 'competitions' &&
                editions.length > 0 &&
                (sports.length > 0 ? (
                    <div className="min-w-0">
                        <CompetitionForm sports={sports} editions={editions} />
                    </div>
                ) : (
                    <Link
                        href="/admin/sports"
                        className="font-bold text-[#B0000C] underline"
                    >
                        Add a sport to create a competition.
                    </Link>
                ))}
        </div>
    );
}

function EditionOptions({ editions }: { editions: Edition[] }) {
    return editions.map((edition) => (
        <option key={edition.id} value={edition.id}>
            {edition.name} ({edition.year})
        </option>
    ));
}

function SportForm({ editions }: { editions: Edition[] }) {
    const form = useForm({
        games_edition_id: editions[0]?.id ?? '',
        name: '',
        code: '',
    });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/admin/sports', {
            preserveScroll: true,
            onSuccess: () => form.reset('name', 'code'),
        });
    }
    return (
        <Panel title="Add sport">
            <form className="scoreup-form-grid" onSubmit={save}>
                <SelectField
                    label="Games edition"
                    value={form.data.games_edition_id}
                    onChange={(event) =>
                        form.setData('games_edition_id', event.target.value)
                    }
                >
                    <EditionOptions editions={editions} />
                </SelectField>
                <label className="grid gap-1 text-sm">
                    Sport name
                    <Input
                        required
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                    />
                </label>
                <label className="grid gap-1 text-sm">
                    Sport code
                    <Input
                        required
                        maxLength={32}
                        value={form.data.code}
                        onChange={(event) =>
                            form.setData('code', event.target.value)
                        }
                    />
                </label>
                <FormErrors errors={form.errors} />
                <Button disabled={form.processing}>Add sport</Button>
            </form>
        </Panel>
    );
}

function VenueForm({ editions }: { editions: Edition[] }) {
    const form = useForm({ games_edition_id: editions[0]?.id ?? '', name: '' });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/admin/venues', {
            preserveScroll: true,
            onSuccess: () => form.reset('name'),
        });
    }
    return (
        <Panel title="Add venue">
            <form className="scoreup-form-grid" onSubmit={save}>
                <SelectField
                    label="Games edition"
                    value={form.data.games_edition_id}
                    onChange={(event) =>
                        form.setData('games_edition_id', event.target.value)
                    }
                >
                    <EditionOptions editions={editions} />
                </SelectField>
                <label className="grid gap-1 text-sm">
                    Venue name
                    <Input
                        required
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                    />
                </label>
                <FormErrors errors={form.errors} />
                <Button disabled={form.processing}>Add venue</Button>
            </form>
        </Panel>
    );
}

function CompetitionForm({
    sports,
    editions,
}: {
    sports: Sport[];
    editions: Edition[];
}) {
    const form = useForm({
        sport_id: sports[0]?.id ?? '',
        name: '',
        code: '',
        category: '',
        format: 'single_elimination',
        has_third_place: false,
        is_medal_event: true,
        minimum_rest_minutes: 0,
        allow_back_to_back: true,
        allow_same_day_multiple_matches: true,
    });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/admin/competitions');
    }
    return (
        <Panel title="Create competition">
            <form className="scoreup-form-grid" onSubmit={save}>
                <SelectField
                    label="Sport"
                    value={form.data.sport_id}
                    onChange={(event) =>
                        form.setData('sport_id', event.target.value)
                    }
                >
                    {sports.map((sport) => (
                        <option key={sport.id} value={sport.id}>
                            {sport.name} ·{' '}
                            {
                                editions.find(
                                    (edition) =>
                                        edition.id === sport.games_edition_id,
                                )?.name
                            }
                        </option>
                    ))}
                </SelectField>
                <label className="grid gap-1 text-sm">
                    Name
                    <Input
                        required
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                    />
                </label>
                <div className="scoreup-form-fields">
                    <label className="grid gap-1 text-sm">
                        Code
                        <Input
                            required
                            maxLength={32}
                            value={form.data.code}
                            onChange={(event) =>
                                form.setData('code', event.target.value)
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
                </div>
                <SelectField
                    label="Tournament format"
                    value={form.data.format}
                    onChange={(event) =>
                        form.setData('format', event.target.value)
                    }
                >
                    <option value="single_elimination">
                        Single elimination
                    </option>
                    <option value="group_knockout">
                        Groups followed by knockout
                    </option>
                </SelectField>
                <label className="flex gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={form.data.has_third_place}
                        onChange={(event) =>
                            form.setData(
                                'has_third_place',
                                event.target.checked,
                            )
                        }
                    />
                    Include a third-place match if there are semifinals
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
                <FormErrors errors={form.errors} />
                <Button disabled={form.processing}>Create competition</Button>
            </form>
        </Panel>
    );
}

function AvailabilityForm({
    venues,
    availability,
}: {
    venues: Venue[];
    availability: Period[];
}) {
    const form = useForm({
        venue_id: venues[0]?.id ?? '',
        available_date: '',
        start_time: '',
        end_time: '',
        availability_status: 'available',
        reason: '',
    });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/admin/venues/' + form.data.venue_id + '/availability', {
            preserveScroll: true,
            onSuccess: () =>
                form.reset(
                    'available_date',
                    'start_time',
                    'end_time',
                    'reason',
                ),
        });
    }
    return (
        <Panel title="Venue availability">
            <form className="scoreup-form-grid" onSubmit={save}>
                <SelectField
                    label="Venue"
                    value={form.data.venue_id}
                    onChange={(event) =>
                        form.setData('venue_id', event.target.value)
                    }
                >
                    {venues.map((venue) => (
                        <option key={venue.id} value={venue.id}>
                            {venue.name}
                        </option>
                    ))}
                </SelectField>
                <label className="grid gap-1 text-sm">
                    Date (Malaysia)
                    <Input
                        required
                        type="date"
                        value={form.data.available_date}
                        onChange={(event) =>
                            form.setData('available_date', event.target.value)
                        }
                    />
                </label>
                <div className="scoreup-form-fields">
                    <label className="grid gap-1 text-sm">
                        Start time
                        <Input
                            required
                            type="time"
                            value={form.data.start_time}
                            onChange={(event) =>
                                form.setData('start_time', event.target.value)
                            }
                        />
                    </label>
                    <label className="grid gap-1 text-sm">
                        End time
                        <Input
                            required
                            type="time"
                            value={form.data.end_time}
                            onChange={(event) =>
                                form.setData('end_time', event.target.value)
                            }
                        />
                    </label>
                </div>
                <SelectField
                    label="Availability"
                    value={form.data.availability_status}
                    onChange={(event) =>
                        form.setData('availability_status', event.target.value)
                    }
                >
                    {[
                        'available',
                        'unavailable',
                        'maintenance',
                        'reserved',
                    ].map((status) => (
                        <option key={status} value={status}>
                            {formatStatus(status)}
                        </option>
                    ))}
                </SelectField>
                <label className="grid gap-1 text-sm">
                    Reason
                    <Input
                        value={form.data.reason}
                        maxLength={500}
                        onChange={(event) =>
                            form.setData('reason', event.target.value)
                        }
                    />
                </label>
                <FormErrors errors={form.errors} />
                <Button disabled={form.processing}>
                    Add availability period
                </Button>
            </form>
            <DataTable<Period>
                name="Venue availability"
                rows={availability.filter(
                    (period) => period.venue_id === form.data.venue_id,
                )}
                rowId={(row) => row.id}
                empty="No availability periods for this venue."
                filters={[
                    {
                        label: 'Availability',
                        value: (row) => row.availability_status,
                    },
                ]}
                columns={[
                    textColumn('Date', (row) => row.available_date, {
                        heading: true,
                    }),
                    textColumn('Start', (row) => row.start_time.slice(0, 5)),
                    textColumn('End', (row) => row.end_time.slice(0, 5)),
                    textColumn(
                        'Availability',
                        (row) => row.availability_status,
                        {
                            cell: (row) => (
                                <TableBadge value={row.availability_status} />
                            ),
                        },
                    ),
                    {
                        id: 'actions',
                        label: 'Actions',
                        align: 'end',
                        cell: (row) => (
                            <TableDelete
                                label="Remove availability period"
                                question={
                                    'Remove this availability period on ' +
                                    row.available_date +
                                    '?'
                                }
                                onConfirm={() =>
                                    router.delete(
                                        '/admin/venue-availability/' + row.id,
                                        { preserveScroll: true },
                                    )
                                }
                            />
                        ),
                    },
                ]}
            />
        </Panel>
    );
}
