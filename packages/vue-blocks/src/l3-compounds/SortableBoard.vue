<script setup lang="ts">
import { ref } from 'vue';
import type { SortableColumn } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    columns: readonly SortableColumn[];
    disabled?: boolean;
    busyItemId?: string | null;
  }>(),
  { disabled: false, busyItemId: null },
);

const emit = defineEmits<{ move: [itemId: string, toColumnId: string] }>();

const dragItemId = ref<string | null>(null);
const overColId = ref<string | null>(null);

function onDragStart(itemId: string, e: DragEvent) {
  dragItemId.value = itemId;
  e.dataTransfer?.setData('text/plain', itemId);
}

function onDragOver(colId: string, e: DragEvent) {
  if (props.disabled) return;
  e.preventDefault();
  overColId.value = colId;
}

function onDrop(colId: string, e: DragEvent) {
  e.preventDefault();
  const itemId = dragItemId.value || e.dataTransfer?.getData('text/plain') || '';
  dragItemId.value = null;
  overColId.value = null;
  if (itemId && !props.disabled) emit('move', itemId, colId);
}
</script>

<template>
  <div data-sortable-board="true" class="flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
    <div
      v-for="(col, colIdx) in columns"
      :key="col.id"
      :data-kanban-col="col.id"
      :class="`flex min-w-[268px] shrink-0 md:min-w-0 flex-col gap-2.5 rounded-lg border p-3 transition-colors ${overColId === col.id ? 'border-primary bg-primary/5' : 'border-border bg-surface-muted/30'}`"
      @dragover="onDragOver(col.id, $event)"
      @dragleave="overColId = overColId === col.id ? null : overColId"
      @drop="onDrop(col.id, $event)"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <Icon name="kanban" :size="14" class-name="text-muted-foreground" />
          <h4 class="truncate text-xs font-semibold uppercase tracking-wide text-foreground">
            {{ col.title }}
          </h4>
        </div>
        <Badge :tone="col.maxItems !== undefined && col.items.length >= col.maxItems ? 'warn' : 'neutral'">
          {{ col.maxItems !== undefined ? `${col.items.length}/${col.maxItems}` : col.items.length }}
        </Badge>
      </div>

      <div class="flex flex-col gap-2 min-h-[7rem]">
        <div
          v-if="col.items.length === 0"
          class="flex flex-1 items-center justify-center rounded-md border border-dashed border-border p-4 text-[11px] text-muted-foreground"
        >
          Drop card here
        </div>
        <CardSurface
          v-for="item in col.items"
          :key="item.id"
          :class-name="`p-3 space-y-2 transition-opacity ${busyItemId === item.id ? 'opacity-60' : ''}`"
        >
          <div
            :data-kanban-item="item.id"
            :draggable="!disabled"
            class="space-y-1.5 cursor-grab active:cursor-grabbing"
            @dragstart="onDragStart(item.id, $event)"
            @dragend="dragItemId = null; overColId = null"
          >
            <div class="flex items-start justify-between gap-2">
              <span class="text-xs font-semibold text-foreground leading-snug">{{ item.title }}</span>
              <Badge v-if="item.badge" :tone="item.tone ? item.tone : 'primary'">{{ item.badge }}</Badge>
            </div>
            <p v-if="item.subtitle" class="text-[11px] text-muted-foreground">{{ item.subtitle }}</p>
            <div class="flex items-center justify-between gap-2 pt-1">
              <span class="text-[11px] text-muted-foreground truncate">
                {{ item.assignee ? item.assignee : 'Unassigned' }}
              </span>
              <div class="flex items-center gap-1">
                <Button
                  v-if="colIdx > 0"
                  size="sm"
                  hierarchy="tertiary"
                  :disabled="disabled"
                  :aria-label="`Move ${item.title} to ${columns[colIdx - 1]!.title}`"
                  class-name="h-6 w-6 px-0"
                  @click="emit('move', item.id, columns[colIdx - 1]!.id)"
                >
                  <Icon name="arrow-left" :size="12" />
                </Button>
                <Button
                  v-if="colIdx < columns.length - 1"
                  size="sm"
                  hierarchy="tertiary"
                  :disabled="disabled"
                  :aria-label="`Move ${item.title} to ${columns[colIdx + 1]!.title}`"
                  class-name="h-6 w-6 px-0"
                  @click="emit('move', item.id, columns[colIdx + 1]!.id)"
                >
                  <Icon name="arrow-right" :size="12" />
                </Button>
              </div>
            </div>
          </div>
        </CardSurface>
      </div>
    </div>
  </div>
</template>
