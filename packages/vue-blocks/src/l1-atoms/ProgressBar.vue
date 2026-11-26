<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    value: number;
    max?: number;
    label?: string;
    tone?: 'primary' | 'good' | 'warn' | 'danger';
    showValue?: boolean;
  }>(),
  { max: 100, tone: 'primary', showValue: false },
);

const FILL_CLASSES = {
  primary: 'bg-primary',
  good: 'bg-success',
  warn: 'bg-warning',
  danger: 'bg-destructive',
};

const pct = computed(() => {
  const safeMax = props.max > 0 ? props.max : 100;
  return Math.max(0, Math.min(100, Math.round((props.value / safeMax) * 100)));
});
</script>

<template>
  <div class="space-y-1">
    <div v-if="label || showValue" class="flex items-center justify-between text-[11px]">
      <span class="text-muted-foreground">{{ label }}</span>
      <span v-if="showValue" class="font-medium tabular-nums text-foreground">{{ pct }}%</span>
    </div>
    <div
      role="progressbar"
      :aria-label="label ?? 'Progress'"
      :aria-valuenow="pct"
      :aria-valuemin="0"
      :aria-valuemax="100"
      class="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
    >
      <div
        :class="`h-full rounded-full transition-all duration-200 ${FILL_CLASSES[tone]}`"
        :style="{ width: `${pct}%` }"
      />
    </div>
  </div>
</template>
