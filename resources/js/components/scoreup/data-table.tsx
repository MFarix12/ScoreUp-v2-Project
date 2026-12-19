import { Link } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ListX,
    RotateCcw,
    Search,
    Trash2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import '../../../css/scoreup-data-table.css';

type SortValue = string | number | null | undefined;
type Column<Row> = {
    id: string;
    label: ReactNode;
    cell: (row: Row) => ReactNode;
    sort?: (row: Row) => SortValue;
    align?: 'center' | 'end';
    heading?: boolean;
    primary?: boolean;
};
type Filter<Row> = {
    label: string;
    value: (row: Row) => SortValue;
    format?: (value: string) => string;
};
type Props<Row> = {
    name: string;
    rows: readonly Row[];
    rowId: (row: Row) => string | number;
    columns: Column<Row>[];
    filters?: Filter<Row>[];
    empty: string;
    emptyAction?: ReactNode;
    loading?: boolean;
    error?: string;
    highlight?: (row: Row) => boolean;
    selected?: (row: Row) => boolean;
    search?: boolean;
};

const collator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: 'base',
});
const pageSizes = [10, 25, 50, 100];

export function textColumn<Row>(
    label: string,
    value: (row: Row) => SortValue,
    options: Partial<Omit<Column<Row>, 'id' | 'label'>> = {},
): Column<Row> {
    return {
        id: label,
        label,
        cell: (row) => value(row) ?? '–',
        sort: value,
        ...options,
    };
}

export function numberColumn<Row>(
    label: string,
    value: (row: Row) => number,
    primary = false,
) {
    return textColumn(label, value, { align: 'end', primary });
}

export function tableLabel(value: string) {
    return value
        .replaceAll('_', ' ')
        .replace(/^./, (first) => first.toUpperCase());
}

export function TableBadge({
    value,
    children,
}: {
    value: string;
    children?: ReactNode;
}) {
    const tone = [
        'active',
        'available',
        'official',
        'published',
        'public',
        'qualified',
        'approved',
        'validated',
        'completed',
    ].includes(value)
        ? 'positive'
        : [
                'pending_validation',
                'pending',
                'tie_break_required',
                'limited',
                'maintenance',
                'high',
            ].includes(value)
          ? 'warning'
          : [
                  'cancelled',
                  'rejected',
                  'unavailable',
                  'urgent',
                  'revoked',
              ].includes(value)
            ? 'danger'
            : 'neutral';
    return (
        <span className="scoreup-table-badge" data-tone={tone}>
            {children ?? tableLabel(value)}
        </span>
    );
}

type Action = { label: string; icon: LucideIcon } & (
    { href: string; onClick?: never } | { href?: never; onClick: () => void }
);

export function TableAction({ label, icon: Icon, href, onClick }: Action) {
    const icon = <Icon aria-hidden="true" />;
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                {href === undefined ? (
                    <button
                        className="scoreup-table-action"
                        type="button"
                        aria-label={label}
                        onClick={onClick}
                    >
                        {icon}
                    </button>
                ) : (
                    <Link
                        className="scoreup-table-action"
                        aria-label={label}
                        href={href}
                    >
                        {icon}
                    </Link>
                )}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}

export function TableDelete({
    label,
    question,
    onConfirm,
}: {
    label: string;
    question: string;
    onConfirm: () => void;
}) {
    return (
        <Dialog>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DialogTrigger asChild>
                        <button
                            className="scoreup-table-action"
                            data-danger
                            type="button"
                            aria-label={label}
                        >
                            <Trash2 aria-hidden="true" />
                        </button>
                    </DialogTrigger>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
            </Tooltip>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{label}</DialogTitle>
                    <DialogDescription>{question}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <DialogClose asChild>
                        <Button variant="destructive" onClick={onConfirm}>
                            {label}
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function DataTable<Row>({
    name,
    rows,
    rowId,
    columns,
    filters = [],
    empty,
    emptyAction,
    loading,
    error,
    highlight,
    selected,
    search = true,
}: Props<Row>) {
    const [query, setQuery] = useState('');
    const [appliedQuery, setAppliedQuery] = useState('');
    const [picked, setPicked] = useState<Record<string, string>>({});
    const [sort, setSort] = useState<{
        id: string;
        direction: 'ascending' | 'descending';
    }>();
    const [size, setSize] = useState(pageSizes[0]);
    const [requestedPage, setPage] = useState(1);
    const viewport = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => setAppliedQuery(query), 180);
        return () => window.clearTimeout(timer);
    }, [query]);

    const keywords = appliedQuery
        .toLocaleLowerCase()
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    const filterOptions = filters
        .map((filter) => ({
            ...filter,
            options: [
                ...new Set(
                    rows
                        .map(filter.value)
                        .filter((value) => value != null && value !== '')
                        .map(String),
                ),
            ].sort(collator.compare),
        }))
        .filter(({ options }) => options.length > 1);
    const activeFilters = filterOptions.filter(({ label, options }) =>
        options.includes(picked[label]),
    );
    const filtered = rows.filter((row) => {
        if (
            !activeFilters.every(
                ({ label, value }) => String(value(row)) === picked[label],
            )
        )
            return false;
        if (!keywords.length) return true;
        const searchable = columns
            .map((column) => column.sort?.(row))
            .join(' ')
            .replaceAll('_', ' ')
            .toLocaleLowerCase();
        return keywords.every((keyword) => searchable.includes(keyword));
    });
    const sortValue = columns.find((column) => column.id === sort?.id)?.sort;
    if (sortValue && sort) {
        filtered.sort((left, right) => {
            const a = sortValue(left);
            const b = sortValue(right);
            if (a == null || b == null)
                return Number(a == null) - Number(b == null);
            const order =
                typeof a === 'number' && typeof b === 'number'
                    ? a - b
                    : collator.compare(String(a), String(b));
            return sort.direction === 'ascending' ? order : -order;
        });
    }

    const count = Math.max(1, Math.ceil(filtered.length / size));
    const page = Math.min(requestedPage, count);
    const start = (page - 1) * size;
    const visible = filtered.slice(start, start + size);
    const numbers = [...new Set([1, page - 1, page, page + 1, count])].filter(
        (number) => number > 0 && number <= count,
    );
    const filteredByUser = Boolean(
        query || appliedQuery || activeFilters.length,
    );
    const busy = loading || query !== appliedQuery;

    useEffect(() => {
        if (viewport.current) viewport.current.scrollTop = 0;
    }, [page, size, appliedQuery, picked, sort]);

    function reset() {
        setQuery('');
        setAppliedQuery('');
        setPicked({});
        setSort(undefined);
        setPage(1);
    }

    return (
        <section
            className="scoreup-data-table"
            aria-label={name}
            aria-busy={busy}
        >
            {(search || filterOptions.length > 0) && (
                <div className="scoreup-table-toolbar">
                    {search && (
                        <label className="scoreup-table-search">
                            <span className="sr-only">Search {name}</span>
                            <Search size={18} aria-hidden="true" />
                            <input
                                type="search"
                                placeholder="Search records"
                                value={query}
                                onChange={(event) => {
                                    setQuery(event.target.value);
                                    setPage(1);
                                }}
                            />
                        </label>
                    )}
                    {filterOptions.map(
                        ({ label, options, format = tableLabel }) => (
                            <label key={label} className="scoreup-table-filter">
                                <span>{label}</span>
                                <select
                                    value={
                                        options.includes(picked[label])
                                            ? picked[label]
                                            : ''
                                    }
                                    onChange={(event) => {
                                        setPicked({
                                            ...picked,
                                            [label]: event.target.value,
                                        });
                                        setPage(1);
                                    }}
                                >
                                    <option value="">All</option>
                                    {options.map((option) => (
                                        <option key={option} value={option}>
                                            {format(option)}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ),
                    )}
                    {(filteredByUser || sort) && (
                        <button
                            className="scoreup-table-reset"
                            type="button"
                            onClick={reset}
                        >
                            <RotateCcw size={15} aria-hidden="true" /> Reset
                            filters
                        </button>
                    )}
                </div>
            )}
            <div
                className="scoreup-table-viewport"
                ref={viewport}
                role="region"
                aria-label={name + ' rows'}
                tabIndex={0}
            >
                <table>
                    <caption className="sr-only">{name}</caption>
                    <thead>
                        <tr>
                            {columns.map(
                                ({ id, label, sort: sortable, align }) => {
                                    const direction =
                                        sort?.id === id
                                            ? sort.direction
                                            : undefined;
                                    const Icon =
                                        direction === 'ascending'
                                            ? ArrowUp
                                            : direction === 'descending'
                                              ? ArrowDown
                                              : ArrowUpDown;
                                    return (
                                        <th
                                            key={id}
                                            scope="col"
                                            data-align={align}
                                            data-column={id}
                                            aria-sort={direction}
                                        >
                                            {sortable ? (
                                                <button
                                                    type="button"
                                                    className="scoreup-table-sort"
                                                    onClick={() => {
                                                        setSort({
                                                            id,
                                                            direction:
                                                                direction ===
                                                                'ascending'
                                                                    ? 'descending'
                                                                    : 'ascending',
                                                        });
                                                        setPage(1);
                                                    }}
                                                >
                                                    {label}
                                                    <Icon
                                                        size={14}
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            ) : (
                                                label
                                            )}
                                        </th>
                                    );
                                },
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 4 }, (_, index) => (
                                <tr key={index} aria-hidden="true">
                                    {columns.map(({ id }) => (
                                        <td key={id}>
                                            <span className="scoreup-table-skeleton" />
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : !error && visible.length ? (
                            visible.map((row) => (
                                <tr
                                    key={rowId(row)}
                                    data-highlight={highlight?.(row)}
                                    data-selected={selected?.(row)}
                                >
                                    {columns.map(
                                        ({
                                            id,
                                            cell,
                                            align,
                                            heading,
                                            primary,
                                        }) => {
                                            const Element = heading
                                                ? 'th'
                                                : 'td';
                                            return (
                                                <Element
                                                    key={id}
                                                    scope={
                                                        heading
                                                            ? 'row'
                                                            : undefined
                                                    }
                                                    data-align={align}
                                                    data-column={id}
                                                    data-primary={primary}
                                                >
                                                    {cell(row)}
                                                </Element>
                                            );
                                        },
                                    )}
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={columns.length}>
                                    <div className="scoreup-table-empty">
                                        <ListX size={26} aria-hidden="true" />
                                        <p role={error ? 'alert' : undefined}>
                                            {error ||
                                                (filteredByUser
                                                    ? 'No records match your search or filters.'
                                                    : empty)}
                                        </p>
                                        {!error &&
                                            (filteredByUser ? (
                                                <button
                                                    className="scoreup-table-reset"
                                                    type="button"
                                                    onClick={reset}
                                                >
                                                    Reset filters
                                                </button>
                                            ) : (
                                                emptyAction
                                            ))}
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            {!loading && !error && (
                <div className="scoreup-table-footer">
                    <p role="status">
                        {filtered.length
                            ? `${start + 1}–${start + visible.length} of ${filtered.length} records`
                            : '0 records'}
                    </p>
                    <label>
                        Rows per page{' '}
                        <select
                            value={size}
                            onChange={(event) => {
                                setSize(Number(event.target.value));
                                setPage(1);
                            }}
                        >
                            {pageSizes.map((option) => (
                                <option key={option} value={option}>
                                    {option}
                                </option>
                            ))}
                        </select>
                    </label>
                    {count > 1 && (
                        <nav aria-label={name + ' pagination'}>
                            <button
                                type="button"
                                aria-label="Previous page"
                                disabled={page === 1}
                                onClick={() => setPage(page - 1)}
                            >
                                <ChevronLeft size={18} />
                            </button>
                            {numbers.map((number, index) => (
                                <span key={number}>
                                    {index > 0 &&
                                        number - numbers[index - 1] > 1 && (
                                            <span aria-hidden="true">…</span>
                                        )}
                                    <button
                                        type="button"
                                        aria-label={`Page ${number}`}
                                        aria-current={
                                            number === page ? 'page' : undefined
                                        }
                                        onClick={() => setPage(number)}
                                    >
                                        {number}
                                    </button>
                                </span>
                            ))}
                            <button
                                type="button"
                                aria-label="Next page"
                                disabled={page === count}
                                onClick={() => setPage(page + 1)}
                            >
                                <ChevronRight size={18} />
                            </button>
                        </nav>
                    )}
                </div>
            )}
            {loading && (
                <p className="sr-only" role="status">
                    Loading {name}
                </p>
            )}
        </section>
    );
}
