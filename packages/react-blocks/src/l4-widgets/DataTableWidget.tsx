import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  buildCsvDocument,
  buildQueryKey,
  buildTableUrlSearch,
  emitToast,
  executeMutation,
  executeQuery,
  fetchRemoteOptions,
  loadSavedTableViews,
  persistSavedTableViews,
  readTableUrlState,
  resolveRemoteOption,
  type ActionSpec,
  type LocaleCode,
  type PaginatedResult,
  type RoleProfile,
  type SavedTableView,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Skeleton } from '../l1-atoms/Skeleton';
import { EmptyState } from '../l2-molecules/EmptyState';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { TypedConfirmDialog } from '../l2-molecules/TypedConfirmDialog';
import { TableBody } from '../l3-compounds/TableBody';
import { TableBulkBar } from '../l3-compounds/TableBulkBar';
import { TableFilterBar } from '../l3-compounds/TableFilterBar';
import { TablePagination } from '../l3-compounds/TablePagination';
import { TableToolbar } from '../l3-compounds/TableToolbar';

export type DataTableSpec = Extract<WidgetSpec, { type: 'data-table' }>;

export interface DataTableWidgetProps {
  spec: DataTableSpec;
  workspaceId: string;
  timeZone: string;
  locale?: LocaleCode;
  role?: RoleProfile;
  onNavigate?: (to: string) => void;
}

export function DataTableWidget({
  spec,
  workspaceId,
  timeZone,
  locale = 'en',
  role = 'admin',
  onNavigate,
}: DataTableWidgetProps) {
  const queryClient = useQueryClient();
  const initial = React.useMemo(
    () => readTableUrlState(typeof window !== 'undefined' ? window.location.search : '', spec.id, spec.syncUrlParams),
    [spec.syncUrlParams, spec.id],
  );
  const [search, setSearch] = React.useState(initial.search);
  const [page, setPage] = React.useState(initial.page);
  const [sortBy, setSortBy] = React.useState<string | undefined>(initial.sortBy);
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>(initial.sortDir);
  const [filters, setFilters] = React.useState<Record<string, string | string[]>>(initial.filters);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [hiddenColumns, setHiddenColumns] = React.useState<string[]>([]);
  const [activeViewId, setActiveViewId] = React.useState('');
  const [savedViews, setSavedViews] = React.useState<SavedTableView[]>(() => loadSavedTableViews(spec.id));
  const [pendingConfirm, setPendingConfirm] = React.useState<{ action: ActionSpec; row?: Record<string, unknown> } | null>(null);

  React.useEffect(() => {
    if (!spec.syncUrlParams || typeof window === 'undefined') return;
    const qs = buildTableUrlSearch(window.location.search, spec.id, { search, page, sortBy, sortDir, filters });
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, [spec.syncUrlParams, spec.id, search, page, sortBy, sortDir, filters]);

  const queryParams = React.useMemo(
    () => ({ search, page, pageSize: spec.pageSize, sortBy, sortDir, filters }),
    [search, page, spec.pageSize, sortBy, sortDir, filters],
  );

  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId, queryParams),
    staleTime: spec.dataSource.staleTimeMs,
    refetchInterval: spec.dataSource.refetchIntervalMs,
    queryFn: ({ signal }) =>
      executeQuery<PaginatedResult<Record<string, unknown>>>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        search,
        page,
        pageSize: spec.pageSize,
        sortBy,
        sortDir,
        filters,
        signal,
      }),
  });

  const actionMutation = useMutation({
    mutationFn: ({ action, row }: { action: ActionSpec; row?: Record<string, unknown> }) =>
      executeMutation({
        endpoint: (action.endpoint ?? '').replace('{id}', String(row?.id ?? '')),
        method: action.method ?? 'POST',
        workspaceId,
        payload: row ? { id: row.id } : { ids: selectedIds },
      }),
    onSuccess: (res) => {
      setSelectedIds([]);
      setPendingConfirm(null);
      emitToast({ tone: 'good', title: 'Action completed', description: res.message });
      void queryClient.invalidateQueries({ queryKey: spec.dataSource.queryKey });
    },
    onError: (err) => {
      setPendingConfirm(null);
      emitToast({ tone: 'danger', title: 'Action failed', description: err.message });
    },
  });

  const triggerAction = (action: ActionSpec, row?: Record<string, unknown>) => {
    if (action.kind === 'navigate' && action.target) {
      onNavigate?.(action.target.replace('{id}', String(row?.id ?? '')));
      return;
    }
    if (action.confirm) {
      setPendingConfirm({ action, row });
      return;
    }
    actionMutation.mutate({ action, row });
  };

  const hasActiveFilters =
    Boolean(search) ||
    Object.values(filters).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v) && v !== 'all'));

  const handleExportCsv = () => {
    if (!query.data) return;
    const activeCols = spec.columns.filter((c) => !hiddenColumns.includes(c.id));
    const csv = buildCsvDocument(query.data.items, activeCols);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = spec.exportFilename ?? `${spec.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    emitToast({ tone: 'info', title: 'CSV exported', description: `${query.data.items.length} rows exported.` });
  };

  if (query.isPending) return <Skeleton variant="table" />;
  if (query.isError) {
    return (
      <ErrorCard title={spec.title ?? 'Table error'} message={query.error.message} widgetId={spec.id} onRetry={() => void query.refetch()} />
    );
  }

  const rows = query.data.items;
  const typedMatchVal =
    pendingConfirm?.action.confirm?.typedMatchKey && pendingConfirm.row
      ? String(pendingConfirm.row[pendingConfirm.action.confirm.typedMatchKey] ?? '')
      : undefined;

  return (
    <CardSurface padded={false} elevated>
      {spec.title || spec.subtitle ? (
        <div className="border-b border-border px-4 py-3">
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
      ) : null}

      <TableToolbar
        search={search}
        totalCount={query.data.total}
        searchPlaceholder={spec.searchPlaceholder}
        hasActiveFilters={hasActiveFilters}
        columns={spec.enableColumnToggle ? spec.columns : []}
        hiddenColumns={hiddenColumns}
        savedViews={savedViews}
        activeViewId={activeViewId}
        canExport={Boolean(spec.exportFilename)}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        onResetFilters={() => { setSearch(''); setFilters({}); setHiddenColumns([]); setActiveViewId(''); setPage(1); }}
        onRefresh={() => void query.refetch()}
        onToggleColumn={(colId, visible) => setHiddenColumns((prev) => (visible ? prev.filter((c) => c !== colId) : [...prev, colId]))}
        onSaveView={
          spec.enableSavedViews
            ? (name) => {
                const nextView: SavedTableView = { id: `v-${Date.now().toString(36)}`, name, search, filters, hiddenColumns };
                const updated = [...savedViews, nextView];
                setSavedViews(updated);
                setActiveViewId(nextView.id);
                persistSavedTableViews(spec.id, updated);
                emitToast({ tone: 'good', title: 'View saved', description: `Saved "${name}".` });
              }
            : undefined
        }
        onSelectView={(id) => {
          const v = savedViews.find((item) => item.id === id);
          if (!v) return;
          setSearch(v.search); setFilters(v.filters); setHiddenColumns(v.hiddenColumns); setActiveViewId(v.id); setPage(1);
        }}
        onExportCsv={handleExportCsv}
        filters={
          <TableFilterBar
            filters={spec.filters}
            values={filters}
            timeZone={timeZone}
            locale={locale}
            resolveRemote={(endpoint, args) => fetchRemoteOptions({ endpoint, workspaceId, ...args })}
            resolveRemoteById={(endpoint, val, signal) => resolveRemoteOption({ endpoint, value: val, workspaceId, signal })}
            onFilterChange={(id, val) => { setFilters((prev) => ({ ...prev, [id]: val })); setPage(1); }}
          />
        }
      />

      <TableBulkBar selectedCount={selectedIds.length} actions={spec.bulkActions} role={role} onAction={(act) => triggerAction(act)} onClear={() => setSelectedIds([])} />

      {rows.length === 0 ? (
        <div className="flex min-h-[260px] items-center justify-center p-6">
          <EmptyState
            title={spec.emptyTitle}
            description={spec.emptyDescription}
            actionLabel={hasActiveFilters ? 'Reset Filters' : undefined}
            onAction={hasActiveFilters ? () => { setSearch(''); setFilters({}); setPage(1); } : undefined}
          />
        </div>
      ) : (
        <TableBody
          rows={rows}
          columns={spec.columns}
          hiddenColumns={hiddenColumns}
          rowActions={spec.rowActions}
          role={role}
          timeZone={timeZone}
          locale={locale}
          selectable={spec.selectable}
          selectedIds={selectedIds}
          sortBy={sortBy}
          sortDir={sortDir}
          onSortChange={(colId) => {
            if (sortBy === colId) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
            else { setSortBy(colId); setSortDir('asc'); }
            setPage(1);
          }}
          onToggleRow={(id, checked) => setSelectedIds((prev) => (checked ? [...prev, id] : prev.filter((item) => item !== id)))}
          onToggleAll={(checked) => setSelectedIds(checked ? rows.map((r) => String(r.id)) : [])}
          onRowAction={(act, row) => triggerAction(act, row)}
          onNavigate={onNavigate}
        />
      )}

      <TablePagination page={query.data.page} pageSize={query.data.pageSize} total={query.data.total} onPageChange={setPage} />

      <TypedConfirmDialog
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.action.confirm?.title ?? 'Confirm action'}
        description={pendingConfirm?.action.confirm?.description ?? ''}
        typedMatch={typedMatchVal}
        confirmLabel={pendingConfirm?.action.confirm?.confirmLabel}
        loading={actionMutation.isPending}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => { if (pendingConfirm) actionMutation.mutate(pendingConfirm); }}
      />
    </CardSurface>
  );
}
