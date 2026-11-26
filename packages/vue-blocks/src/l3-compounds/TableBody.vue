<script setup lang="ts">
import { computed } from 'vue';
import {
  computeSelectionFlags,
  formatInWorkspaceTimeZone,
  getVisibleTableColumns,
  hasPermission,
  type ActionSpec,
  type LocaleCode,
  type RoleProfile,
  type TableColumnSpec,
} from '@ui-forge/contracts';
import Badge, { type BadgeTone } from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Checkbox from '../l1-atoms/Checkbox.vue';
import Icon from '../l1-atoms/Icon.vue';
import UserText from '../l1-atoms/UserText.vue';
import DropdownMenu from '../l2-molecules/DropdownMenu.vue';

const props = withDefaults(
  defineProps<{
    rows: readonly Record<string, unknown>[];
    columns: readonly TableColumnSpec[];
    hiddenColumns?: readonly string[];
    rowActions?: readonly ActionSpec[];
    role?: RoleProfile;
    timeZone: string;
    locale?: LocaleCode;
    selectable?: boolean;
    selectedIds?: readonly string[];
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
    minHeightPx?: number;
    maxHeightPx?: number;
  }>(),
  {
    hiddenColumns: () => [],
    rowActions: () => [],
    role: 'admin',
    locale: 'en',
    selectable: false,
    selectedIds: () => [],
    minHeightPx: 260,
    maxHeightPx: 560,
  },
);

const emit = defineEmits<{
  sortChange: [columnId: string];
  toggleRow: [rowId: string, checked: boolean];
  toggleAll: [checked: boolean];
  rowAction: [action: ActionSpec, row: Record<string, unknown>];
  navigate: [to: string];
}>();

const visibleColumns = computed(() => getVisibleTableColumns(props.columns, props.hiddenColumns));
const selectionFlags = computed(() => computeSelectionFlags(props.rows, props.selectedIds));

function statusTone(val: string): BadgeTone {
  const s = val.toLowerCase();
  if (['running', 'active', 'reported', 'completed'].includes(s)) return 'good';
  if (['scheduled', 'onboarding', 'opened', 'delivered'].includes(s)) return 'primary';
  if (['clicked', 'draft'].includes(s)) return 'warn';
  if (['submitted', 'suppressed', 'failed'].includes(s)) return 'danger';
  return 'neutral';
}

function menuItems() {
  return props.rowActions.map((act) => ({
    id: act.id,
    label: act.label,
    destructive: act.hierarchy === 'destructive',
    disabled: !hasPermission(act.permission, props.role),
    disabledReason: act.permission,
  }));
}

function triggerById(actionId: string, row: Record<string, unknown>) {
  const found = props.rowActions.find((a) => a.id === actionId);
  if (found) emit('rowAction', found, row);
}
</script>

<template>
  <div
    data-slot="table-scroll"
    class="w-full overflow-auto"
    :style="{ minHeight: `${minHeightPx}px`, maxHeight: maxHeightPx ? `${maxHeightPx}px` : undefined }"
  >
    <table class="w-full border-collapse text-sm">
      <thead class="sticky top-0 z-10 bg-surface-muted text-xs text-muted-foreground shadow-[inset_0_-1px_0_var(--hf-border)]">
        <tr>
          <th v-if="selectable" class="w-10 px-4 py-2.5 text-start">
            <Checkbox
              :checked="selectionFlags.allChecked"
              :indeterminate="selectionFlags.someChecked"
              aria-label="Select all rows"
              @checked-change="emit('toggleAll', $event)"
            />
          </th>
          <th
            v-for="col in visibleColumns"
            :key="col.id"
            :class="`px-4 py-2.5 font-medium whitespace-nowrap ${col.align === 'end' ? 'text-end' : 'text-start'}`"
          >
            <button
              v-if="col.sortable"
              type="button"
              class="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
              @click="emit('sortChange', col.id)"
            >
              <span>{{ col.header }}</span>
              <Icon v-if="sortBy === col.id && sortDir === 'asc'" name="arrow-up" :size="12" />
              <Icon v-else-if="sortBy === col.id && sortDir === 'desc'" name="arrow-down" :size="12" />
              <Icon v-else name="arrow-up-down" :size="12" class-name="opacity-40" />
            </button>
            <span v-else>{{ col.header }}</span>
          </th>
          <th v-if="rowActions.length > 0" class="px-4 py-2.5 text-end font-medium whitespace-nowrap">Actions</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-border">
        <tr
          v-for="row in rows"
          :key="String(row.id)"
          :data-row-id="String(row.id)"
          :class="`transition-colors hover:bg-surface-muted/40 ${selectedIds.includes(String(row.id)) ? 'bg-primary/5' : ''}`"
        >
          <td v-if="selectable" class="w-10 px-4 py-3">
            <Checkbox
              :checked="selectedIds.includes(String(row.id))"
              :aria-label="`Select row ${String(row.id)}`"
              @checked-change="emit('toggleRow', String(row.id), $event)"
            />
          </td>
          <td
            v-for="col in visibleColumns"
            :key="col.id"
            :class="`px-4 py-3 ${col.align === 'end' ? 'text-end' : 'text-start'}`"
          >
            <button
              v-if="col.kind === 'link' && col.linkTemplate"
              type="button"
              class="font-medium text-primary hover:underline text-start cursor-pointer"
              @click="emit('navigate', col.linkTemplate.replace('{id}', String(row.id)))"
            >
              <UserText :text="String(row[col.accessorKey])" />
            </button>
            <UserText v-else-if="col.kind === 'user-text'" :text="String(row[col.accessorKey])" class-name="font-medium" />
            <Badge v-else-if="col.kind === 'status'" :tone="statusTone(String(row[col.accessorKey]))">
              {{ String(row[col.accessorKey]) }}
            </Badge>
            <Badge v-else-if="col.kind === 'badge'" tone="primary">{{ String(row[col.accessorKey]) }}</Badge>
            <span v-else-if="col.kind === 'percent'" class="tabular-nums">{{ Number(row[col.accessorKey]).toFixed(1) }}%</span>
            <span v-else-if="col.kind === 'number'" class="tabular-nums font-medium">{{ Number(row[col.accessorKey]).toLocaleString() }}</span>
            <span v-else-if="col.kind === 'date-tz'" class="text-xs text-muted-foreground whitespace-nowrap">
              {{ formatInWorkspaceTimeZone(String(row[col.accessorKey]), timeZone, locale) }}
            </span>
            <div v-else-if="col.kind === 'tags' && Array.isArray(row[col.accessorKey])" class="flex flex-wrap gap-1">
              <Badge v-for="tag in (row[col.accessorKey] as string[]).slice(0, 3)" :key="String(tag)" tone="neutral">{{ String(tag) }}</Badge>
            </div>
            <span v-else :dir="col.ltr ? 'ltr' : undefined" :class="col.ltr ? 'font-mono text-xs' : ''">
              {{ String(row[col.accessorKey]) }}
            </span>
          </td>
          <td v-if="rowActions.length > 0" class="px-4 py-3 text-end whitespace-nowrap">
            <span v-if="rowActions.length === 1" :title="!hasPermission(rowActions[0]!.permission, role) ? `Requires ${rowActions[0]!.permission}` : undefined">
              <Button size="sm" :hierarchy="rowActions[0]!.hierarchy" :disabled="!hasPermission(rowActions[0]!.permission, role)" @click="emit('rowAction', rowActions[0]!, row)">
                <Icon v-if="!hasPermission(rowActions[0]!.permission, role)" name="lock" :size="12" />
                {{ rowActions[0]!.label }}
              </Button>
            </span>
            <DropdownMenu v-else :aria-label="`Row actions for ${String(row.id)}`" :items="menuItems()" @select="triggerById($event, row)" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
