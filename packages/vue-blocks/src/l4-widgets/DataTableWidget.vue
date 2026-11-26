<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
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
import CardSurface from '../l1-atoms/CardSurface.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import EmptyState from '../l2-molecules/EmptyState.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import TypedConfirmDialog from '../l2-molecules/TypedConfirmDialog.vue';
import TableBody from '../l3-compounds/TableBody.vue';
import TableBulkBar from '../l3-compounds/TableBulkBar.vue';
import TableFilterBar from '../l3-compounds/TableFilterBar.vue';
import TablePagination from '../l3-compounds/TablePagination.vue';
import TableToolbar from '../l3-compounds/TableToolbar.vue';

export type DataTableSpec = Extract<WidgetSpec, { type: 'data-table' }>;

const props = withDefaults(
  defineProps<{
    spec: DataTableSpec;
    workspaceId: string;
    timeZone: string;
    locale?: LocaleCode;
    role?: RoleProfile;
  }>(),
  { locale: 'en', role: 'admin' },
);

const emit = defineEmits<{ navigate: [to: string] }>();

const init = readTableUrlState(typeof window !== 'undefined' ? window.location.search : '', props.spec.id, props.spec.syncUrlParams);
const queryClient = useQueryClient();
const search = ref(init.search);
const page = ref(init.page);
const sortBy = ref<string | undefined>(init.sortBy);
const sortDir = ref<'asc' | 'desc'>(init.sortDir);
const filters = ref<Record<string, string | string[]>>(init.filters);
const selectedIds = ref<string[]>([]);
const hiddenColumns = ref<string[]>([]);
const activeViewId = ref('');
const savedViews = ref<SavedTableView[]>(loadSavedTableViews(props.spec.id));
const pendingConfirm = ref<{ action: ActionSpec; row?: Record<string, unknown> } | null>(null);

watch([search, page, sortBy, sortDir, filters], () => {
  if (!props.spec.syncUrlParams || typeof window === 'undefined') return;
  const qs = buildTableUrlSearch(window.location.search, props.spec.id, {
    search: search.value,
    page: page.value,
    sortBy: sortBy.value,
    sortDir: sortDir.value,
    filters: filters.value,
  });
  window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
}, { deep: true });

const queryParams = computed(() => ({
  search: search.value,
  page: page.value,
  pageSize: props.spec.pageSize,
  sortBy: sortBy.value,
  sortDir: sortDir.value,
  filters: filters.value,
}));

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId, queryParams.value)),
  staleTime: props.spec.dataSource.staleTimeMs,
  refetchInterval: props.spec.dataSource.refetchIntervalMs,
  queryFn: ({ signal }) =>
    executeQuery<PaginatedResult<Record<string, unknown>>>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      search: search.value,
      page: page.value,
      pageSize: props.spec.pageSize,
      sortBy: sortBy.value,
      sortDir: sortDir.value,
      filters: filters.value,
      signal,
    }),
});

const actionMutation = useMutation({
  mutationFn: ({ action, row }: { action: ActionSpec; row?: Record<string, unknown> }) =>
    executeMutation({
      endpoint: (action.endpoint ?? '').replace('{id}', String(row?.id ?? '')),
      method: action.method ?? 'POST',
      workspaceId: props.workspaceId,
      payload: row ? { id: row.id } : { ids: selectedIds.value },
    }),
  onSuccess: (res) => {
    selectedIds.value = [];
    pendingConfirm.value = null;
    emitToast({ tone: 'good', title: 'Action completed', description: res.message });
    void queryClient.invalidateQueries({ queryKey: props.spec.dataSource.queryKey });
  },
  onError: (err) => {
    pendingConfirm.value = null;
    emitToast({ tone: 'danger', title: 'Action failed', description: err.message });
  },
});

const hasActiveFilters = computed(
  () => Boolean(search.value) || Object.values(filters.value).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v) && v !== 'all')),
);

const typedMatchVal = computed(() => {
  const key = pendingConfirm.value?.action.confirm?.typedMatchKey;
  if (!key || !pendingConfirm.value?.row) return undefined;
  return String(pendingConfirm.value.row[key] ?? '');
});

function triggerAction(action: ActionSpec, row?: Record<string, unknown>) {
  if (action.kind === 'navigate' && action.target) { emit('navigate', action.target.replace('{id}', String(row?.id ?? ''))); return; }
  if (action.confirm) { pendingConfirm.value = { action, row }; return; }
  actionMutation.mutate({ action, row });
}

function handleSaveView(name: string) {
  const nextView: SavedTableView = { id: `v-${Date.now().toString(36)}`, name, search: search.value, filters: { ...filters.value }, hiddenColumns: [...hiddenColumns.value] };
  savedViews.value = [...savedViews.value, nextView];
  activeViewId.value = nextView.id;
  persistSavedTableViews(props.spec.id, savedViews.value);
  emitToast({ tone: 'good', title: 'View saved', description: `Saved "${name}".` });
}

function handleSelectView(id: string) {
  const v = savedViews.value.find((item) => item.id === id);
  if (!v) return;
  search.value = v.search; filters.value = { ...v.filters }; hiddenColumns.value = [...v.hiddenColumns]; activeViewId.value = v.id; page.value = 1;
}

function handleExportCsv() {
  if (!query.data.value) return;
  const cols = props.spec.columns.filter((c) => !hiddenColumns.value.includes(c.id));
  const csv = buildCsvDocument(query.data.value.items, cols);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = props.spec.exportFilename ?? `${props.spec.id}.csv`; a.click();
  URL.revokeObjectURL(url);
  emitToast({ tone: 'info', title: 'CSV exported', description: `${query.data.value.items.length} rows exported.` });
}

function handleSort(colId: string) {
  if (sortBy.value === colId) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc';
  else { sortBy.value = colId; sortDir.value = 'asc'; }
  page.value = 1;
}
function resetAll() { search.value = ''; filters.value = {}; hiddenColumns.value = []; activeViewId.value = ''; page.value = 1; }
function toggleCol(colId: string, visible: boolean) { hiddenColumns.value = visible ? hiddenColumns.value.filter((c) => c !== colId) : [...hiddenColumns.value, colId]; }
function toggleRow(id: string, checked: boolean) { selectedIds.value = checked ? [...selectedIds.value, id] : selectedIds.value.filter((x) => x !== id); }
function toggleAll(checked: boolean) { const items = query.data.value ? query.data.value.items : []; selectedIds.value = checked ? items.map((r) => String(r.id)) : []; }
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="table" />
  <ErrorCard v-else-if="query.isError.value" :title="spec.title ?? 'Table error'" :message="query.error.value?.message ?? 'Unknown error'" :widget-id="spec.id" @retry="query.refetch()" />
  <CardSurface v-else-if="query.data.value" :padded="false" elevated>
    <div v-if="spec.title || spec.subtitle" class="border-b border-border px-4 py-3">
      <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
      <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
    </div>

    <TableToolbar
      :search="search"
      :total-count="query.data.value.total"
      :search-placeholder="spec.searchPlaceholder"
      :has-active-filters="hasActiveFilters"
      :columns="spec.enableColumnToggle ? spec.columns : []"
      :hidden-columns="hiddenColumns"
      :saved-views="savedViews"
      :active-view-id="activeViewId"
      :can-export="Boolean(spec.exportFilename)"
      :enable-saved-views="spec.enableSavedViews"
      @search-change="(v) => { search = v; page = 1; }"
      @reset-filters="resetAll"
      @refresh="query.refetch()"
      @toggle-column="toggleCol"
      @save-view="handleSaveView"
      @select-view="handleSelectView"
      @export-csv="handleExportCsv"
    >
      <template #filters>
        <TableFilterBar
          :filters="spec.filters"
          :values="filters"
          :time-zone="timeZone"
          :locale="locale"
          :resolve-remote="(ep, args) => fetchRemoteOptions({ endpoint: ep, workspaceId, ...args })"
          :resolve-remote-by-id="(ep, val, signal) => resolveRemoteOption({ endpoint: ep, value: val, workspaceId, signal })"
          @filter-change="(id, val) => { filters = { ...filters, [id]: val }; page = 1; }"
        />
      </template>
    </TableToolbar>

    <TableBulkBar :selected-count="selectedIds.length" :actions="spec.bulkActions" :role="role" @action="triggerAction($event)" @clear="selectedIds = []" />

    <div v-if="query.data.value.items.length === 0" class="flex min-h-[260px] items-center justify-center p-6">
      <EmptyState :title="spec.emptyTitle" :description="spec.emptyDescription" :action-label="hasActiveFilters ? 'Reset Filters' : undefined" @action="resetAll" />
    </div>
    <TableBody
      v-else
      :rows="query.data.value.items"
      :columns="spec.columns"
      :hidden-columns="hiddenColumns"
      :row-actions="spec.rowActions"
      :role="role"
      :time-zone="timeZone"
      :locale="locale"
      :selectable="spec.selectable"
      :selected-ids="selectedIds"
      :sort-by="sortBy"
      :sort-dir="sortDir"
      @sort-change="handleSort"
      @toggle-row="toggleRow"
      @toggle-all="toggleAll"
      @row-action="(act, row) => triggerAction(act, row)"
      @navigate="emit('navigate', $event)"
    />

    <TablePagination :page="query.data.value.page" :page-size="query.data.value.pageSize" :total="query.data.value.total" @page-change="page = $event" />

    <TypedConfirmDialog
      :open="Boolean(pendingConfirm)"
      :title="pendingConfirm?.action.confirm?.title ?? 'Confirm action'"
      :description="pendingConfirm?.action.confirm?.description ?? ''"
      :typed-match="typedMatchVal"
      :confirm-label="pendingConfirm?.action.confirm?.confirmLabel"
      :loading="actionMutation.isPending.value"
      @cancel="pendingConfirm = null"
      @confirm="pendingConfirm && actionMutation.mutate(pendingConfirm)"
    />
  </CardSurface>
</template>
