import { Link, router } from '@inertiajs/react';
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
    SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import type { Option } from '@/types/tournament';

export type PublicEdition = Option & { year: number; start_date: string };
export type PublicEvent = Option & {
    sport_id: string;
    sport_name: string;
    category: string | null;
};
export type PublicFilters = Partial<
    Record<
        'edition' | 'sport' | 'competition' | 'team' | 'day' | 'status' | 'tab',
        string
    >
>;
type Field = {
    key: keyof PublicFilters;
    label: string;
    all?: string;
    options: Option[];
};

export type FilterCatalog = {
    edition: PublicEdition | null;
    editions: PublicEdition[];
    sports: Option[];
    competitions: PublicEvent[];
    teams: Option[];
    filters: PublicFilters;
};

export const matchStatuses = {
    upcoming: 'Upcoming',
    ongoing: 'In progress',
    completed: 'Completed',
    pending: 'Result pending',
    postponed: 'Postponed',
    cancelled: 'Cancelled',
};

export function publicQuery(filters: PublicFilters) {
    return Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value),
    );
}

export function CompetitionBanner({
    title,
    edition,
    tabs,
}: {
    title: string;
    edition?: string;
    tabs: {
        label: string;
        href: string;
        filters: PublicFilters;
        active: boolean;
    }[];
}) {
    return (
        <div className="scoreup-competition-banner">
            <div className="scoreup-public-container scoreup-competition-heading">
                {edition && <p>{edition}</p>}
                <h1>{title}</h1>
            </div>
            <nav
                className="scoreup-competition-tabbar"
                aria-label={title + ' sections'}
            >
                <div className="scoreup-public-container">
                    {tabs.map((tab) => (
                        <Link
                            key={tab.label}
                            href={tab.href}
                            data={publicQuery(tab.filters)}
                            aria-current={tab.active ? 'page' : undefined}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </div>
            </nav>
        </div>
    );
}

const dateHeading = new Intl.DateTimeFormat('en-MY', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});
const isoDate = (day: string) => Date.parse(day + 'T00:00:00Z');

export function dateLabel(day: string) {
    return dateHeading.format(isoDate(day));
}

function competitionDay(day: string, start?: string) {
    return start
        ? Math.round((isoDate(day) - isoDate(start)) / 86_400_000) + 1
        : 0;
}

export function DayNavigation({
    dates,
    day,
    start,
    onChange,
}: {
    dates: string[];
    day: string;
    start?: string;
    onChange: (day: string) => void;
}) {
    if (!dates.length) return null;

    const index = dates.indexOf(day);
    const number = index >= 0 ? competitionDay(day, start) : 0;
    const previous = dates[index - 1];
    const next = dates[index + 1];

    return (
        <div className="scoreup-day-navigation">
            <button
                type="button"
                aria-label="Previous competition day"
                disabled={!previous}
                onClick={() => previous && onChange(previous)}
            >
                <ChevronLeft aria-hidden="true" />
            </button>
            <div aria-live="polite">
                <p>
                    {index < 0
                        ? 'All competition days'
                        : number > 0
                          ? 'Competition day ' + number
                          : 'Selected date'}
                </p>
                {index >= 0 && <time dateTime={day}>{dateLabel(day)}</time>}
            </div>
            <button
                type="button"
                aria-label="Next competition day"
                disabled={!next}
                onClick={() => next && onChange(next)}
            >
                <ChevronRight aria-hidden="true" />
            </button>
        </div>
    );
}

function FilterField({
    field,
    value,
    onChange,
}: {
    field: Field;
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <label className="scoreup-competition-field">
            <span>{field.label}</span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                {field.all !== undefined && (
                    <option value="">{field.all}</option>
                )}
                {field.options.map((option) => (
                    <option key={option.id} value={option.id}>
                        {option.name}
                    </option>
                ))}
            </select>
        </label>
    );
}

function changeFilter(
    values: PublicFilters,
    field: keyof PublicFilters,
    value: string,
): PublicFilters {
    if (field === 'edition') return { tab: values.tab, edition: value };
    if (field === 'sport')
        return { ...values, sport: value, competition: '', team: '', day: '' };
    if (field === 'competition')
        return { ...values, competition: value, team: '', day: '' };
    return { ...values, [field]: value };
}

export function CompetitionFilters({
    catalog,
    filters,
    onChange,
    reset,
    mode,
    dates = [],
}: {
    catalog: FilterCatalog;
    filters: PublicFilters;
    onChange: (values: PublicFilters) => void;
    reset: PublicFilters;
    mode: 'matches' | 'bracket' | 'medals' | 'standings';
    dates?: string[];
}) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(filters);

    function fields(values: PublicFilters): Field[] {
        const fieldsForEdition: Field[] = [
            {
                key: 'edition',
                label: 'Games edition',
                all: catalog.edition ? undefined : 'Select an edition',
                options: catalog.editions,
            },
        ];
        if (values.edition !== filters.edition) return fieldsForEdition;

        const events = catalog.competitions
            .filter((event) => !values.sport || event.sport_id === values.sport)
            .map((event) => ({
                id: event.id,
                name:
                    event.category &&
                    !event.name
                        .toLowerCase()
                        .includes(event.category.toLowerCase())
                        ? event.name + ' · ' + event.category
                        : event.name,
            }));
        if (mode !== 'medals') {
            fieldsForEdition.push(
                {
                    key: 'sport',
                    label: 'Sport',
                    all: 'All sports',
                    options: catalog.sports,
                },
                {
                    key: 'competition',
                    label: 'Competition / category',
                    all:
                        mode === 'matches' || !events.length
                            ? 'All competitions'
                            : undefined,
                    options: events,
                },
            );
        }
        if (mode !== 'bracket') {
            fieldsForEdition.push({
                key: 'team',
                label: 'Team / college',
                all: 'All teams',
                options: catalog.teams,
            });
        }
        if (mode === 'matches') {
            fieldsForEdition.push(
                {
                    key: 'day',
                    label: 'Competition date',
                    options: [
                        { id: 'all', name: 'All dates' },
                        ...dates.map((date) => ({
                            id: date,
                            name: dateLabel(date),
                        })),
                    ],
                },
                {
                    key: 'status',
                    label: 'Match status',
                    all: 'All statuses',
                    options: Object.entries(matchStatuses).map(
                        ([id, name]) => ({ id, name }),
                    ),
                },
            );
        }

        return fieldsForEdition;
    }

    const renderFields = (
        values: PublicFilters,
        update: (updated: PublicFilters) => void,
    ) =>
        fields(values).map((field) => (
            <FilterField
                key={field.key}
                field={field}
                value={values[field.key] || (field.key === 'day' ? 'all' : '')}
                onChange={(value) =>
                    update(changeFilter(values, field.key, value))
                }
            />
        ));

    return (
        <div
            className="scoreup-competition-toolbar"
            aria-label="Competition filters"
        >
            {mode === 'matches' && (
                <Sheet
                    open={open}
                    onOpenChange={(next) => {
                        if (next) setDraft(filters);
                        setOpen(next);
                    }}
                >
                    <SheetTrigger asChild>
                        <button
                            className="scoreup-competition-control"
                            type="button"
                        >
                            <SlidersHorizontal size={17} aria-hidden="true" />
                            Filters
                        </button>
                    </SheetTrigger>
                    <SheetContent className="scoreup-competition-drawer w-full sm:max-w-md">
                        <div className="px-5 pt-6 pr-12">
                            <SheetTitle>Match filters</SheetTitle>
                            <SheetDescription>
                                Choose the fixtures you want to see.
                            </SheetDescription>
                        </div>
                        <div className="scoreup-competition-drawer-fields">
                            {renderFields(draft, setDraft)}
                            {draft.edition !== filters.edition && (
                                <p className="text-sm text-slate-600">
                                    Apply the edition to load its sports and
                                    teams.
                                </p>
                            )}
                        </div>
                        <div className="scoreup-competition-drawer-actions">
                            <button
                                type="button"
                                className="scoreup-competition-control"
                                onClick={() =>
                                    setDraft({
                                        ...reset,
                                        edition: catalog.editions[0]?.id,
                                    })
                                }
                            >
                                Reset filters
                            </button>
                            <SheetClose asChild>
                                <button
                                    type="button"
                                    className="scoreup-competition-control"
                                >
                                    Close
                                </button>
                            </SheetClose>
                            <button
                                type="button"
                                className="scoreup-competition-control scoreup-competition-primary"
                                onClick={() => {
                                    onChange(draft);
                                    setOpen(false);
                                }}
                            >
                                Apply filters
                            </button>
                        </div>
                    </SheetContent>
                </Sheet>
            )}
            <div className="scoreup-competition-filter-fields">
                {renderFields(filters, onChange)}
                <button
                    type="button"
                    className="scoreup-competition-control"
                    onClick={() => onChange(reset)}
                >
                    <RotateCcw size={15} aria-hidden="true" />
                    Reset filters
                </button>
            </div>
        </div>
    );
}

export function usePublicFilterNavigation(path: string) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>();
    const change = (filters: PublicFilters) => {
        const reportError = () => {
            setError(
                'Could not load the records. Change a filter or reset filters to try again.',
            );
            return false;
        };
        router.get(path, publicQuery(filters), {
            preserveScroll: true,
            preserveState: true,
            onStart: () => {
                setLoading(true);
                setError(undefined);
            },
            onFinish: () => setLoading(false),
            onNetworkError: reportError,
            onHttpException: reportError,
        });
    };
    return { change, loading, error };
}

export function CompetitionEmpty({ children }: { children: ReactNode }) {
    return (
        <div className="scoreup-competition-empty">
            <CalendarDays aria-hidden="true" size={24} />
            <p>{children}</p>
        </div>
    );
}
