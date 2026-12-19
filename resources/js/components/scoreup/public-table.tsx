import { ChevronLeft, ChevronRight, ListX } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import '../../../css/scoreup-public-table.css';

export type PublicColumn<Row> = {
    id: string;
    label: ReactNode;
    cell: (row: Row) => ReactNode;
    fullLabel?: string;
    width?: string;
    heading?: boolean;
    numeric?: boolean;
    emphasized?: boolean;
};

export function publicNumber<Row>(
    id: string,
    label: string,
    cell: (row: Row) => number,
    fullLabel?: string,
): PublicColumn<Row> {
    return { id, label, cell, fullLabel, numeric: true };
}

type Props<Row> = {
    name: string;
    rows: readonly Row[];
    rowId: (row: Row) => string | number;
    columns: PublicColumn<Row>[];
    empty: string;
    layout?: 'matches' | 'standings' | 'medals';
    loading?: boolean;
    error?: string;
    highlight?: (row: Row) => boolean;
    selected?: (row: Row) => boolean;
};

const pageSize = 10;

export function PublicTable<Row>({
    name,
    rows,
    rowId,
    columns,
    empty,
    layout,
    loading,
    error,
    highlight,
    selected,
}: Props<Row>) {
    const [pagination, setPagination] = useState({ rows, page: 1 });
    const pageCount = Math.ceil(rows.length / pageSize);
    const page = pagination.rows === rows ? pagination.page : 1;
    const visible = rows.slice((page - 1) * pageSize, page * pageSize);

    function goToPage(next: number) {
        setPagination({ rows, page: next });
    }

    return (
        <section
            className="scoreup-public-table"
            data-layout={layout}
            aria-label={name}
            aria-busy={loading}
        >
            <table role="table">
                <caption className="sr-only">{name}</caption>
                <colgroup>
                    {columns.map((column) => (
                        <col key={column.id} style={{ width: column.width }} />
                    ))}
                </colgroup>
                <thead role="rowgroup">
                    <tr role="row">
                        {columns.map(({ id, label, fullLabel, numeric }) => (
                            <th
                                key={id}
                                scope="col"
                                role="columnheader"
                                data-numeric={numeric}
                                title={fullLabel}
                            >
                                {fullLabel ? (
                                    <>
                                        <span className="sr-only">
                                            {fullLabel}
                                        </span>
                                        <span aria-hidden="true">{label}</span>
                                    </>
                                ) : (
                                    label
                                )}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody role="rowgroup">
                    {loading ? (
                        Array.from({ length: 3 }, (_, index) => (
                            <tr key={index} role="row" aria-hidden="true">
                                {columns.map(({ id }) => (
                                    <td key={id} role="cell" data-column={id}>
                                        <span className="scoreup-public-table-skeleton" />
                                    </td>
                                ))}
                            </tr>
                        ))
                    ) : !error && visible.length ? (
                        visible.map((row) => (
                            <tr
                                key={rowId(row)}
                                role="row"
                                data-highlight={highlight?.(row)}
                                data-selected={selected?.(row)}
                            >
                                {columns.map(
                                    ({
                                        id,
                                        label,
                                        fullLabel,
                                        cell,
                                        heading,
                                        numeric,
                                        emphasized,
                                    }) => {
                                        const Cell = heading ? 'th' : 'td';
                                        return (
                                            <Cell
                                                key={id}
                                                role={
                                                    heading
                                                        ? 'rowheader'
                                                        : 'cell'
                                                }
                                                scope={
                                                    heading ? 'row' : undefined
                                                }
                                                data-column={id}
                                                data-numeric={numeric}
                                                data-emphasized={emphasized}
                                            >
                                                {!heading && (
                                                    <span
                                                        className="scoreup-public-cell-label"
                                                        aria-hidden="true"
                                                    >
                                                        {fullLabel ?? label}
                                                    </span>
                                                )}
                                                <div className="scoreup-public-cell-value">
                                                    {cell(row)}
                                                </div>
                                            </Cell>
                                        );
                                    },
                                )}
                            </tr>
                        ))
                    ) : (
                        <tr role="row">
                            <td
                                role="cell"
                                colSpan={columns.length}
                                className="scoreup-public-table-message"
                            >
                                <ListX size={24} aria-hidden="true" />
                                <p role={error ? 'alert' : undefined}>
                                    {error || empty}
                                </p>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
            {loading && (
                <p className="sr-only" role="status">
                    Loading {name}
                </p>
            )}
            {!loading && !error && pageCount > 1 && (
                <nav
                    className="scoreup-public-table-pagination"
                    aria-label={name + ' pagination'}
                >
                    <button
                        type="button"
                        disabled={page === 1}
                        onClick={() => goToPage(page - 1)}
                        aria-label="Previous page"
                    >
                        <ChevronLeft size={17} aria-hidden="true" /> Previous
                    </button>
                    <span aria-live="polite">
                        Page {page} of {pageCount}
                    </span>
                    <button
                        type="button"
                        disabled={page === pageCount}
                        onClick={() => goToPage(page + 1)}
                        aria-label="Next page"
                    >
                        Next <ChevronRight size={17} aria-hidden="true" />
                    </button>
                </nav>
            )}
        </section>
    );
}
