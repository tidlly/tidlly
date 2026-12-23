'use client';

// The console's list component: shadcn/ui's data table on TanStack Table.
//
// It takes the same props as the kit's DataTable (ui/data.table.tsx) and keeps
// its URL state helpers (useTableQuery, useOpenRow), so a page chooses a mode
// the same way:
//   · server — `query` + `onQueryChange` and the page of `rows` + `total` the
//     API returned. TanStack runs in manual mode: paging, sorting, search and
//     filters are the API's.
//   · client — no `query`: TanStack sorts and pages `rows` here, after the
//     page's own search text and filter `match` functions.
// Column visibility and density are remembered per `id` (localStorage), rows
// can be selected for bulk actions, and the CSV export is unchanged.
// Docs: docs/tidlly/admin-console.md
import React, { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ColumnDef,
  columnVisibilityFeature,
  ColumnVisibilityState,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSelectionFeature,
  RowSelectionState,
  rowSortingFeature,
  sortFn_basic,
  SortingState,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  applyQueryPatch,
  DataColumn,
  DataTableProps,
  emptyQuery,
  Icon,
  PAGE_SIZES,
  TableQuery,
} from '@gitroom/frontend/components/tidlly/ui';
import { cn } from './cn';
import { Button } from './button';
import { Input } from './input';
import { Checkbox } from './controls';
import { Skeleton } from './misc';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './menus';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';

// What the table can do. In server mode the sorted and paginated row models
// are bypassed (manualSorting / manualPagination) and the API does that work.
const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: { basic: sortFn_basic },
});

// Radix Select has no empty value; this one stands for "no filter".
const ALL = '__all';

// Cells that start like a formula are prefixed with ' so a spreadsheet shows
// them as text (names and emails come from users).
const csvCell = (v: unknown) => {
  const raw = v === null || v === undefined ? '' : String(v);
  const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const download = (filename: string, text: string) => {
  // BOM so Excel opens Arabic text as UTF-8.
  const blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const readStored = <T,>(key: string, fallback: T): T => {
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeStored = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // private mode / blocked storage: the setting just isn't remembered
  }
};

const textOf = (node: ReactNode) => (typeof node === 'string' ? node : '');

const alignClass = (align?: DataColumn<unknown>['align']) =>
  align === 'right' || align === 'end' ? 'text-end' : align === 'center' ? 'text-center' : 'text-start';

export function DataTable<R>({
  id,
  columns,
  rows,
  rowKey,
  mode,
  query: controlled,
  onQueryChange,
  total,
  loading,
  error,
  onRetry,
  searchable = true,
  searchPlaceholder,
  searchText,
  filters = [],
  toolbar,
  onRowClick,
  activeKey,
  selectable,
  bulkActions,
  empty,
  exportAll,
  paginate = true,
}: DataTableProps<R>) {
  const t = useT();
  const server = mode ? mode === 'server' : !!onQueryChange && !!controlled;
  const [local, setLocal] = useState<TableQuery>(() => emptyQuery(paginate ? PAGE_SIZES[0] : 10000));
  const query = controlled && onQueryChange ? controlled : local;
  const change = useCallback(
    (patch: Partial<TableQuery>) => {
      if (controlled && onQueryChange) {
        onQueryChange(patch);
        return;
      }
      setLocal((q) => applyQueryPatch(q, patch));
    },
    [controlled, onQueryChange]
  );

  // Remembered view settings
  const [hidden, setHidden] = useState<string[]>(() => columns.filter((c) => c.defaultHidden).map((c) => c.key));
  const [dense, setDense] = useState(false);
  useEffect(() => {
    setHidden(readStored(`tdw-dt:${id}:hidden`, hidden));
    setDense(readStored(`tdw-dt:${id}:dense`, false));
  }, [id]);
  const toggleColumn = (key: string) => {
    const next = hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key];
    setHidden(next);
    writeStored(`tdw-dt:${id}:hidden`, next);
  };
  const toggleDense = () => {
    setDense(!dense);
    writeStored(`tdw-dt:${id}:dense`, !dense);
  };

  // Search box: typed text goes to the query after a pause. `change` is read
  // from a ref so a filter picked meanwhile isn't undone by a stale closure.
  const [draft, setDraft] = useState(query.search);
  const changeRef = useRef(change);
  changeRef.current = change;
  useEffect(() => {
    if (draft.trim() !== query.search) setDraft(query.search);
  }, [query.search]);
  useEffect(() => {
    if (draft.trim() === query.search) return;
    const timer = setTimeout(() => changeRef.current({ search: draft.trim() }), 300);
    return () => clearTimeout(timer);
  }, [draft]);

  // Client mode: the page's own search text and filter matchers run first,
  // TanStack sorts and pages what is left.
  const data = useMemo(() => {
    if (server) return rows;
    const q = query.search.toLowerCase();
    return rows.filter((r) => {
      if (q) {
        const hay = searchText
          ? searchText(r)
          : columns.map((c) => String(c.csv?.(r) ?? c.sortValue?.(r) ?? '')).join(' ');
        if (!hay.toLowerCase().includes(q)) return false;
      }
      return filters.every((f) => !query.filters[f.key] || !f.match || f.match(r, query.filters[f.key]));
    });
  }, [server, rows, query.search, query.filters, columns, filters, searchText]);

  const defs = useMemo<ColumnDef<typeof features, R>[]>(
    () =>
      columns.map((c) => ({
        id: c.key,
        accessorFn: (row) => (c.sortValue ? c.sortValue(row) ?? '' : (row as Record<string, unknown>)[c.key]),
        header: () => c.label,
        cell: ({ row }) =>
          c.render ? c.render(row.original) : ((row.original as Record<string, unknown>)[c.key] as ReactNode),
        enableSorting: !!c.sortable && (server || !!c.sortValue),
        sortFn: 'basic',
        enableHiding: c.hideable !== false,
        meta: c,
      })),
    [columns, server]
  );

  const sorting = useMemo<SortingState>(
    () => (query.sort && query.order ? [{ id: query.sort, desc: query.order === 'desc' }] : []),
    [query.sort, query.order]
  );
  const columnVisibility = useMemo<ColumnVisibilityState>(
    () => hidden.reduce((all, key) => ({ ...all, [key]: false }), {}),
    [hidden]
  );
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  // Selection is cleared whenever the query changes.
  const queryKey = JSON.stringify(query);
  useEffect(() => setRowSelection({}), [queryKey]);

  const table = useTable({
    features,
    data,
    columns: defs,
    getRowId: (row) => rowKey(row),
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      pagination: { pageIndex: query.page, pageSize: query.pageSize },
    },
    manualPagination: server,
    manualSorting: server,
    rowCount: server ? total ?? rows.length : undefined,
    enableRowSelection: !!selectable,
    onRowSelectionChange: setRowSelection,
    autoResetPageIndex: false,
  });

  const sortBy = (c: DataColumn<R>) => {
    // asc → desc → default
    if (query.sort !== c.key) change({ sort: c.key, order: 'asc' });
    else if (query.order !== 'desc') change({ sort: c.key, order: 'desc' });
    else change({ sort: '', order: '' });
  };

  const pageRows = table.getRowModel().rows;
  const count = server ? total ?? rows.length : data.length;
  const pages = Math.max(1, Math.ceil(count / query.pageSize));
  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);
  const clearSelection = () => setRowSelection({});

  const [exporting, setExporting] = useState(false);
  // Server mode exports only with exportAll (the whole query, not one page).
  const exportable =
    server && !exportAll ? [] : columns.filter((c) => c.csv && (c.exportAlways || !hidden.includes(c.key)));
  const runExport = async () => {
    setExporting(true);
    try {
      const all =
        server && exportAll ? await exportAll() : table.getPrePaginatedRowModel().rows.map((r) => r.original);
      const head = exportable.map((c) => csvCell(c.title || textOf(c.label) || c.key));
      const body = all.map((r) => exportable.map((c) => csvCell(c.csv!(r))).join(','));
      download(`${id}.csv`, [head.join(','), ...body].join('\r\n'));
    } finally {
      setExporting(false);
    }
  };

  const filtered = !!query.search || Object.values(query.filters).some(Boolean);
  const colSpan = table.getVisibleLeafColumns().length + (selectable ? 1 : 0);
  const from = count ? query.page * query.pageSize + 1 : 0;
  const to = Math.min(count, (query.page + 1) * query.pageSize);
  const cellPad = dense ? 'py-[4px]' : 'py-[8px]';

  return (
    <div className="grid min-w-0 gap-[10px]">
      <div className="flex flex-wrap items-center gap-[8px]">
        {searchable ? (
          <div className="relative w-[260px] max-w-full mobile:w-full">
            <Icon
              name="search"
              size={14}
              className="pointer-events-none absolute start-[10px] top-1/2 -translate-y-1/2 text-adm-muted-foreground"
            />
            <Input
              type="search"
              className="ps-[30px]"
              aria-label={searchPlaceholder || t('tdw_dt_search', 'Search')}
              placeholder={searchPlaceholder || t('tdw_dt_search', 'Search')}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </div>
        ) : null}
        {filters.map((f) => (
          <Select
            key={f.key}
            value={query.filters[f.key] || ALL}
            onValueChange={(v) => change({ filters: { [f.key]: v === ALL ? '' : v } })}
          >
            <SelectTrigger aria-label={f.label} className="w-auto border-dashed">
              <span className="text-adm-muted-foreground">{f.label}</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('tdw_dt_all', 'All')}</SelectItem>
              {f.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
        {filtered ? (
          <Button
            variant="ghost"
            onClick={() =>
              change({
                search: '',
                filters: filters.reduce((all, f) => ({ ...all, [f.key]: '' }), {}),
              })
            }
          >
            {t('tdw_dt_clear', 'Clear')}
            <Icon name="x" size={14} />
          </Button>
        ) : null}
        <span className="flex-1" />
        {toolbar}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Icon name="layers" size={14} />
              {t('tdw_dt_view', 'View')}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[200px]">
            <DropdownMenuLabel>{t('tdw_dt_columns', 'Columns')}</DropdownMenuLabel>
            {columns
              .filter((c) => c.hideable !== false && (c.title || textOf(c.label)))
              .map((c) => (
                <DropdownMenuCheckboxItem
                  key={c.key}
                  checked={!hidden.includes(c.key)}
                  onCheckedChange={() => toggleColumn(c.key)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {c.title || textOf(c.label)}
                </DropdownMenuCheckboxItem>
              ))}
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={dense} onCheckedChange={toggleDense} onSelect={(e) => e.preventDefault()}>
              {t('tdw_dt_compact', 'Compact rows')}
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {exportable.length ? (
          <Button variant="outline" disabled={exporting || !count} onClick={runExport}>
            <Icon name="download" size={14} />
            {exporting ? t('tdw_dt_exporting', 'Exporting…') : t('tdw_dt_export_short', 'Export')}
          </Button>
        ) : null}
      </div>

      <div className="relative overflow-hidden rounded-[10px] border border-adm-border bg-adm-card shadow-sm" aria-busy={loading || undefined}>
        <Table
          wrapClassName="max-h-[calc(100dvh-230px)] min-h-[160px] mobile:max-h-none"
          className={cn('transition-opacity duration-150', loading && pageRows.length ? 'opacity-60' : '')}
        >
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {selectable ? (
                  <TableHead className="w-[40px] pe-0">
                    <Checkbox
                      aria-label={t('tdw_dt_select_page', 'Select all on this page')}
                      checked={
                        table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false
                      }
                      disabled={!pageRows.length}
                      onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
                    />
                  </TableHead>
                ) : null}
                {group.headers.map((header) => {
                  const c = header.column.columnDef.meta as DataColumn<R>;
                  const active = query.sort === c.key && !!query.order;
                  return (
                    <TableHead
                      key={header.id}
                      style={{ width: c.width }}
                      className={alignClass(c.align)}
                      aria-sort={active ? (query.order === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      {header.column.getCanSort() ? (
                        <button
                          type="button"
                          className={cn(
                            'group -mx-[6px] inline-flex h-[26px] items-center gap-[4px] rounded-[5px] px-[6px] outline-none transition-colors hover:bg-adm-accent hover:text-adm-foreground focus-visible:ring-2 focus-visible:ring-adm-ring/40',
                            active && 'text-adm-foreground'
                          )}
                          onClick={() => sortBy(c)}
                        >
                          <table.FlexRender header={header} />
                          <Icon
                            name={active ? (query.order === 'desc' ? 'arrow-down' : 'arrow-up') : 'arrow-up-down'}
                            size={12}
                            className={cn('transition-opacity', active ? 'opacity-100' : 'opacity-40 group-hover:opacity-100')}
                          />
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {error ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={colSpan} className="py-[40px]">
                  <div className="grid justify-items-center gap-[6px] text-center text-adm-muted-foreground">
                    <Icon name="triangle-alert" size={20} />
                    <span className="text-adm-foreground">{t('tdw_dt_error', 'Couldn’t load this list.')}</span>
                    <span className="text-[12px]">{error}</span>
                    {onRetry ? (
                      <Button variant="outline" size="sm" onClick={onRetry}>
                        <Icon name="refresh-cw" size={12} />
                        {t('tdw_dt_retry', 'Try again')}
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ) : loading && !pageRows.length ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {selectable ? <TableCell /> : null}
                  {table.getVisibleLeafColumns().map((col) => (
                    <TableCell key={col.id} className="py-[12px]">
                      <Skeleton className="h-[12px] w-[70%]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : pageRows.length ? (
              pageRows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() || activeKey === row.id ? 'selected' : undefined}
                  className={cn(onRowClick && 'cursor-pointer outline-none focus-visible:bg-adm-muted')}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key === 'Enter' && e.target === e.currentTarget) onRowClick(row.original);
                        }
                      : undefined
                  }
                >
                  {selectable ? (
                    <TableCell className={cn('w-[40px] pe-0', cellPad)} onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label={t('tdw_dt_select_row', 'Select row')}
                        checked={row.getIsSelected()}
                        onCheckedChange={(v) => row.toggleSelected(!!v)}
                      />
                    </TableCell>
                  ) : null}
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(cellPad, alignClass((cell.column.columnDef.meta as DataColumn<R>).align))}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={colSpan} className="py-[40px] text-center text-adm-muted-foreground">
                  {filtered ? t('tdw_dt_no_match', 'Nothing matches these filters.') : empty || t('tdw_dt_empty', 'Nothing here yet.')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {selectable && selectedRows.length ? (
          <div className="flex items-center gap-[10px] border-t border-adm-border bg-adm-muted px-[12px] py-[6px] text-[13px]">
            <span className="font-medium">{t('tdw_dt_selected', '{{count}} selected', { count: selectedRows.length })}</span>
            <span className="flex-1" />
            {bulkActions?.(selectedRows, clearSelection)}
            <Button variant="ghost" size="sm" onClick={clearSelection}>
              {t('tdw_dt_clear_selection', 'Clear selection')}
            </Button>
          </div>
        ) : null}
      </div>

      {paginate ? (
        <div className="flex flex-wrap items-center gap-[12px] text-[12px] text-adm-muted-foreground">
          <span className="tabular-nums">
            {t('tdw_dt_range', '{{from}}–{{to}} of {{total}}', {
              from: from.toLocaleString('en-US'),
              to: to.toLocaleString('en-US'),
              total: count.toLocaleString('en-US'),
            })}
          </span>
          <span className="flex-1" />
          <Select value={String(query.pageSize)} onValueChange={(v) => change({ pageSize: Number(v) })}>
            <SelectTrigger aria-label={t('tdw_dt_page_size', 'Rows per page')} className="h-[28px] w-auto text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {PAGE_SIZES.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {t('tdw_dt_per_page', '{{count}} per page', { count: n })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="tabular-nums">
            {t('tdw_dt_page_of', 'Page {{page}} of {{pages}}', { page: query.page + 1, pages })}
          </span>
          <div className="flex items-center gap-[4px]">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={t('tdw_page_previous', 'Previous')}
              disabled={query.page <= 0}
              onClick={() => change({ page: query.page - 1 })}
            >
              <Icon name="chevron-left" size={14} className="rtl:-scale-x-100" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={t('tdw_page_next', 'Next')}
              disabled={query.page >= pages - 1}
              onClick={() => change({ page: query.page + 1 })}
            >
              <Icon name="chevron-right" size={14} className="rtl:-scale-x-100" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
