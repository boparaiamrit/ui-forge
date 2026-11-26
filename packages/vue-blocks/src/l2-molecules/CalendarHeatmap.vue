<script setup lang="ts">
import { computed, ref } from 'vue';
import { quantizeHeatmapCells } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    cells: readonly { date: string; count: number }[];
    title?: string;
  }>(),
  { title: '28-Day Simulation Activity' },
);

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LEVEL_CLASS = ['bg-surface-muted/80', 'bg-primary/20', 'bg-primary/45', 'bg-primary/72', 'bg-primary'];
const quantized = computed(() => quantizeHeatmapCells(props.cells));
const hovered = ref<{ date: string; count: number } | null>(null);
</script>

<template>
  <div data-slot="calendar-heatmap" class="space-y-2.5">
    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span class="font-semibold text-foreground">{{ title }}</span>
      <span class="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
        {{ hovered ? `${hovered.date} · ${hovered.count} events` : `${cells.length} days` }}
      </span>
    </div>
    <div class="grid grid-cols-7 gap-1.5 text-center text-[10px] font-medium text-muted-foreground">
      <span v-for="d in DAYS" :key="d">{{ d }}</span>
    </div>
    <div class="grid grid-cols-7 gap-1.5" role="grid" :aria-label="title">
      <button
        v-for="cell in quantized"
        :key="cell.date"
        type="button"
        :title="`${cell.date}: ${cell.count} events`"
        :aria-label="`${cell.date}: ${cell.count} events`"
        :class="`h-7 rounded-md border border-border/50 transition-all hover:scale-[1.04] hover:ring-2 hover:ring-primary/45 cursor-pointer ${LEVEL_CLASS[cell.level]}`"
        @mouseenter="hovered = cell"
        @focus="hovered = cell"
      />
    </div>
    <div class="flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
      <span>Less</span>
      <span v-for="(cls, idx) in LEVEL_CLASS" :key="idx" :class="`h-2.5 w-2.5 rounded-[3px] border border-border/50 ${cls}`" />
      <span>More</span>
    </div>
  </div>
</template>
