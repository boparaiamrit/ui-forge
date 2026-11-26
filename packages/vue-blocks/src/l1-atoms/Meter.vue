<script setup lang="ts">
import { computed } from 'vue';

export interface MeterSegment {
  label: string;
  value: number;
  tone?: 'primary' | 'good' | 'warn' | 'danger' | 'neutral';
}

const props = withDefaults(
  defineProps<{
    segments: readonly MeterSegment[];
    showLegend?: boolean;
  }>(),
  { showLegend: true },
);

const BG_MAP = {
  primary: 'bg-primary',
  good: 'bg-success',
  warn: 'bg-warning',
  danger: 'bg-destructive',
  neutral: 'bg-muted-foreground/35',
};

const total = computed(() => Math.max(1, props.segments.reduce((s, x) => s + Math.max(0, x.value), 0)));

function capClass(idx: number): string {
  if (idx === 0) return 'rounded-s-full rounded-e-xs';
  if (idx === props.segments.length - 1) return 'rounded-e-full rounded-s-xs';
  return 'rounded-xs';
}
</script>

<template>
  <div data-slot="meter" class="space-y-2.5">
    <div class="flex h-3.5 w-full gap-1 rounded-full bg-surface-muted/70 p-0.5" role="img" aria-label="Segmented meter">
      <div
        v-for="(seg, idx) in segments"
        :key="seg.label"
        :title="`${seg.label}: ${seg.value}%`"
        :class="`h-full transition-all hover:brightness-110 ${capClass(idx)} ${BG_MAP[seg.tone ?? 'primary']}`"
        :style="{ width: `${(Math.max(0, seg.value) / total) * 100}%` }"
      />
    </div>
    <div v-if="showLegend" class="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
      <span
        v-for="seg in segments"
        :key="seg.label"
        class="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-surface-muted/40 px-2.5 py-0.5"
      >
        <span :class="`h-2 w-2 rounded-full ${BG_MAP[seg.tone ?? 'primary']}`" />
        <span>{{ seg.label }}</span>
        <span class="font-semibold tabular-nums text-foreground">{{ seg.value }}%</span>
      </span>
    </div>
  </div>
</template>
