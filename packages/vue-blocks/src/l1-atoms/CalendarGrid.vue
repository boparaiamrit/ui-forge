<script setup lang="ts">
import { computed } from 'vue';
import {
  buildMonthGrid,
  formatMonthHeading,
  ICON_PATHS,
  shiftMonth,
  WEEKDAY_LABELS_MON,
} from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    year: number;
    month: number;
    todayIso?: string;
    selectedIso?: string;
    rangeFrom?: string;
    rangeTo?: string;
    minIso?: string;
    maxIso?: string;
    locale?: string;
  }>(),
  { locale: 'en' },
);

const emit = defineEmits<{
  selectDate: [iso: string];
  monthChange: [year: number, month: number];
}>();

const cells = computed(() =>
  buildMonthGrid(props.year, props.month, {
    todayIso: props.todayIso,
    selectedIso: props.selectedIso,
    rangeFrom: props.rangeFrom,
    rangeTo: props.rangeTo,
    minIso: props.minIso,
    maxIso: props.maxIso,
  }),
);

function prev() {
  const n = shiftMonth(props.year, props.month, -1);
  emit('monthChange', n.year, n.month);
}
function next() {
  const n = shiftMonth(props.year, props.month, 1);
  emit('monthChange', n.year, n.month);
}
</script>

<template>
  <div class="w-64 select-none">
    <div class="mb-2 flex items-center justify-between px-1">
      <button
        type="button"
        aria-label="Previous month"
        class="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted hover:text-foreground cursor-pointer"
        @click="prev"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="rtl:rotate-180" aria-hidden="true" v-html="ICON_PATHS['chevron-left']" />
      </button>
      <span class="text-xs font-semibold text-foreground">{{ formatMonthHeading(year, month, locale) }}</span>
      <button
        type="button"
        aria-label="Next month"
        class="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted hover:text-foreground cursor-pointer"
        @click="next"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="rtl:rotate-180" aria-hidden="true" v-html="ICON_PATHS['chevron-right']" />
      </button>
    </div>

    <div class="mb-1 grid grid-cols-7 text-center text-[10px] font-medium text-muted-foreground">
      <div v-for="day in WEEKDAY_LABELS_MON" :key="day" class="py-1">{{ day }}</div>
    </div>

    <div role="grid" aria-label="Calendar days" class="grid grid-cols-7 gap-0.5">
      <button
        v-for="cell in cells"
        :key="cell.iso"
        type="button"
        :data-date="cell.iso"
        :disabled="cell.isDisabled"
        :aria-pressed="cell.isSelected || cell.isRangeStart || cell.isRangeEnd"
        :class="`h-8 rounded-md text-xs tabular-nums transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 ${
          cell.isSelected || cell.isRangeStart || cell.isRangeEnd
            ? 'bg-primary font-semibold text-primary-foreground'
            : cell.isInRange
              ? 'bg-primary/15 text-primary'
              : cell.inCurrentMonth
                ? 'text-foreground hover:bg-surface-muted'
                : 'text-muted-foreground/50 hover:bg-surface-muted/60'
        } ${cell.isToday && !(cell.isSelected || cell.isRangeStart || cell.isRangeEnd) ? 'ring-1 ring-primary' : ''}`"
        @click="emit('selectDate', cell.iso)"
      >
        {{ cell.day }}
      </button>
    </div>
  </div>
</template>
