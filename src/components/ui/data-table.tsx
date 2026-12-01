'use client';

/**
 * Shared TanStack Table renderer for the whole admin panel.
 *
 * Usage:
 *   const columns: ColumnDef<Row>[] = [
 *     { accessorKey: 'name', header: 'Name' },                       // sortable by default
 *     { accessorKey: 'amount', header: 'Amount', meta: { align: 'right' },
 *       cell: ({ row }) => fmt(row.original.amount) },
 *     { id: 'actions', header: '', cell: ({ row }) => <Button/> },  // display column, not sortable
 *   ];
 *   <DataTable columns={columns} data={rows} loading={loading} empty="No rows" />
 *
 * Column `meta` options: align ('left' | 'center' | 'right'), className (td), headerClassName (th).
 * Give a column a `footer` to render a totals row.
 */

import * as React from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
  type RowData,
} from '@tanstack/react-table';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { ArrowUpDown, ChevronLeft, ChevronRight } from '@/components/icons/fa-icons';

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'left' | 'center' | 'right';
    className?: string;
    headerClassName?: string;
  }
}

const alignClass = (a?: 'left' | 'center' | 'right') =>
  a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left';

export interface DataTableProps<T> {
  columns: ColumnDef<T, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  data: T[];
  loading?: boolean;
  /** Shown when there are no rows (after filtering). */
  empty?: React.ReactNode;
  /** Rows per page. Pass `false` to show every row (no pagination bar). */
  pageSize?: number | false;
  pageSizes?: number[];
  /** Text search across all columns, usually from a search box on the page. */
  globalFilter?: string;
  initialSorting?: SortingState;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string | undefined;
  getRowId?: (row: T, index: number) => string;
  /** Extra classes for the <table>, e.g. a min width. */
  className?: string;
  /** Classes for the header row. */
  headerClassName?: string;
  /** Smaller paddings for dense report tables. */
  dense?: boolean;
  /** Plural noun for the pagination summary, e.g. "orders". */
  noun?: string;
}

export function DataTable<T>({
  columns,
  data,
  loading,
  empty = 'No records found.',
  pageSize = 10,
  pageSizes = [10, 20, 50, 100],
  globalFilter,
  initialSorting = [],
  onRowClick,
  rowClassName,
  getRowId,
  className,
  headerClassName,
  dense,
  noun = 'records',
}: DataTableProps<T>) {
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting);
  const paginate = pageSize !== false;

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: globalFilter ?? '' },
    onSortingChange: setSorting,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(paginate ? { getPaginationRowModel: getPaginationRowModel() } : {}),
    initialState: paginate ? { pagination: { pageSize: pageSize as number, pageIndex: 0 } } : undefined,
    autoResetPageIndex: true,
  });

  const rows = table.getRowModel().rows;
  const colCount = table.getVisibleLeafColumns().length;
  const total = table.getFilteredRowModel().rows.length;
  const hasFooter = table.getFooterGroups().some((g) => g.headers.some((h) => h.column.columnDef.footer));
  const cellPad = dense ? 'py-2' : 'py-3';

  const { pageIndex, pageSize: size } = table.getState().pagination;
  const from = total === 0 ? 0 : pageIndex * size + 1;
  const to = Math.min((pageIndex + 1) * size, total);

  return (
    <div className="w-full">
      <Table className={className}>
        <TableHeader className={cn('bg-muted/30', headerClassName)}>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="border-b border-border/40 hover:bg-transparent">
              {hg.headers.map((h) => {
                const meta = h.column.columnDef.meta;
                const canSort = h.column.getCanSort();
                const sorted = h.column.getIsSorted();
                const content = h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext());
                return (
                  <TableHead
                    key={h.id}
                    colSpan={h.colSpan}
                    aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                    className={cn(
                      'px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground first:pl-4 last:pr-4',
                      dense ? 'h-9' : 'h-11',
                      alignClass(meta?.align),
                      meta?.headerClassName
                    )}
                  >
                    {canSort && content ? (
                      <button
                        type="button"
                        onClick={h.column.getToggleSortingHandler()}
                        className={cn(
                          'inline-flex cursor-pointer select-none items-center gap-1 uppercase hover:text-foreground',
                          sorted && 'text-foreground'
                        )}
                      >
                        {content}
                        <ArrowUpDown className={cn('h-3 w-3', sorted ? 'opacity-100' : 'opacity-40')} />
                      </button>
                    ) : (
                      content
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>

        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={`sk-${i}`} className="hover:bg-transparent">
                <TableCell colSpan={colCount} className={cn('px-4', cellPad)}>
                  <div className="h-6 animate-pulse rounded-md bg-muted" />
                </TableCell>
              </TableRow>
            ))
          ) : rows.length ? (
            rows.map((row: Row<T>) => (
              <TableRow
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                className={cn(
                  'border-b border-border/30 transition-colors hover:bg-muted/40',
                  onRowClick && 'cursor-pointer',
                  rowClassName?.(row.original)
                )}
              >
                {row.getVisibleCells().map((cell) => {
                  const meta = cell.column.columnDef.meta;
                  return (
                    <TableCell
                      key={cell.id}
                      className={cn('px-3 first:pl-4 last:pr-4', cellPad, alignClass(meta?.align), meta?.className)}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={colCount} className="py-12 text-center text-sm text-muted-foreground">
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>

        {hasFooter && !loading && rows.length > 0 && (
          <TableFooter className="bg-muted/40">
            {table.getFooterGroups().map((fg) => (
              <TableRow key={fg.id} className="hover:bg-transparent">
                {fg.headers.map((h) => {
                  const meta = h.column.columnDef.meta;
                  return (
                    <TableCell
                      key={h.id}
                      className={cn('px-3 font-semibold first:pl-4 last:pr-4', cellPad, alignClass(meta?.align), meta?.className)}
                    >
                      {h.isPlaceholder ? null : flexRender(h.column.columnDef.footer, h.getContext())}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableFooter>
        )}
      </Table>

      {paginate && !loading && total > Math.min(...pageSizes, size) && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border/40 px-4 py-3 text-xs sm:flex-row">
          <span className="tabular-nums text-muted-foreground">
            {from}–{to} of {total} {noun}
          </span>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-muted-foreground">
              Rows
              <select
                value={size}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="h-8 cursor-pointer rounded-lg border border-border/70 bg-background px-2 text-xs text-foreground outline-none"
              >
                {pageSizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous page"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border/70 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[3.5rem] text-center font-medium tabular-nums">
                {pageIndex + 1} / {table.getPageCount() || 1}
              </span>
              <button
                type="button"
                aria-label="Next page"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border/70 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export type { ColumnDef } from '@tanstack/react-table';
