<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import Button from '../l1-atoms/Button.vue';
import Badge from '../l1-atoms/Badge.vue';
import Checkbox from '../l1-atoms/Checkbox.vue';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';
import SearchInput from '../l2-molecules/SearchInput.vue';

export interface SavedTableView {
  id: string;
  name: string;
  search: string;
  filters: Record<string, string | string[]>;
  hiddenColumns: string[];
}

withDefaults(
  defineProps<{
    search: string;
    totalCount: number;
    searchPlaceholder?: string;
    hasActiveFilters?: boolean;
    columns?: readonly { id: string; header: string; hideable?: boolean }[];
    hiddenColumns?: readonly string[];
    savedViews?: readonly SavedTableView[];
    activeViewId?: string;
    canExport?: boolean;
    enableSavedViews?: boolean;
  }>(),
  {
    hasActiveFilters: false,
    columns: () => [],
    hiddenColumns: () => [],
    savedViews: () => [],
    activeViewId: '',
    canExport: false,
    enableSavedViews: false,
  },
);

const emit = defineEmits<{
  searchChange: [value: string];
  resetFilters: [];
  refresh: [];
  toggleColumn: [columnId: string, visible: boolean];
  saveView: [name: string];
  selectView: [viewId: string];
  exportCsv: [];
}>();

const viewDraft = ref('');
const openPanel = ref<'views' | 'columns' | null>(null);
const hostRef = ref<HTMLDivElement | null>(null);

function commitView() {
  if (!viewDraft.value.trim()) return;
  emit('saveView', viewDraft.value.trim());
  viewDraft.value = '';
}

function onDoc(e: MouseEvent) {
  if (hostRef.value && !hostRef.value.contains(e.target as Node)) openPanel.value = null;
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') openPanel.value = null;
}

onMounted(() => {
  document.addEventListener('mousedown', onDoc);
  window.addEventListener('keydown', onKey);
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDoc);
  window.removeEventListener('keydown', onKey);
});
</script>

<template>
  <div ref="hostRef" class="flex flex-col gap-3 border-b border-border p-3 sm:p-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-1 items-center gap-2.5 min-w-0 w-full sm:w-auto sm:min-w-[14rem]">
        <SearchInput
          :value="search"
          :placeholder="searchPlaceholder"
          @change="emit('searchChange', $event)"
        />
        <Badge tone="neutral">{{ totalCount }} records</Badge>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Button v-if="hasActiveFilters" size="sm" hierarchy="tertiary" @click="emit('resetFilters')">
          <Icon name="rotate-ccw" :size="14" />
          Reset Filters
        </Button>

        <div v-if="enableSavedViews" class="relative">
          <button
            type="button"
            :aria-expanded="openPanel === 'views'"
            class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted cursor-pointer"
            @click="openPanel = openPanel === 'views' ? null : 'views'"
          >
            <Icon name="bookmark" :size="14" />
            Views ({{ savedViews.length }})
          </button>
          <div
            v-if="openPanel === 'views'"
            class="absolute end-0 top-full z-50 mt-1 w-64 rounded-lg border border-border bg-surface p-3 shadow-lg space-y-2.5"
          >
            <div class="text-xs font-semibold text-foreground">Saved Views</div>
            <div class="space-y-1">
              <p v-if="savedViews.length === 0" class="text-[11px] text-muted-foreground">No saved views yet.</p>
              <button
                v-for="v in savedViews"
                :key="v.id"
                type="button"
                :class="`flex w-full items-center justify-between rounded px-2 py-1.5 text-start text-xs cursor-pointer ${activeViewId === v.id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-surface-muted'}`"
                @click="emit('selectView', v.id); openPanel = null"
              >
                <span class="truncate">{{ v.name }}</span>
                <Badge v-if="activeViewId === v.id" tone="primary">Active</Badge>
              </button>
            </div>
            <div class="flex items-center gap-1.5 border-t border-border pt-2">
              <Input id="saved-view-name-input" :value="viewDraft" placeholder="View name..." class-name="h-8 text-xs" @change="viewDraft = $event" />
              <Button size="sm" hierarchy="primary" :disabled="!viewDraft.trim()" @click="commitView">Save</Button>
            </div>
          </div>
        </div>

        <div v-if="columns.length > 0" class="relative">
          <button
            type="button"
            :aria-expanded="openPanel === 'columns'"
            class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted cursor-pointer"
            @click="openPanel = openPanel === 'columns' ? null : 'columns'"
          >
            <Icon name="columns" :size="14" />
            Columns
          </button>
          <div
            v-if="openPanel === 'columns'"
            class="absolute end-0 top-full z-50 mt-1 w-52 rounded-lg border border-border bg-surface p-2.5 shadow-lg space-y-1.5"
          >
            <div class="text-xs font-semibold text-foreground">Toggle Columns</div>
            <label
              v-for="col in columns.filter((c) => c.hideable !== false)"
              :key="col.id"
              class="flex items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-surface-muted cursor-pointer"
            >
              <Checkbox :checked="!hiddenColumns.includes(col.id)" @checked-change="emit('toggleColumn', col.id, $event)" />
              <span>{{ col.header }}</span>
            </label>
          </div>
        </div>

        <Button v-if="canExport" size="sm" hierarchy="secondary" @click="emit('exportCsv')">
          <Icon name="download" :size="14" />
          Export CSV
        </Button>

        <Button size="sm" hierarchy="secondary" aria-label="Refresh table" @click="emit('refresh')">
          <Icon name="refresh" :size="14" />
        </Button>
        <slot name="actions" />
      </div>
    </div>
    <div v-if="$slots.filters">
      <slot name="filters" />
    </div>
  </div>
</template>
