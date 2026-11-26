<script setup lang="ts">
import { computed, useId } from 'vue';
import { computeSparklineGeometry } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    values: readonly number[];
    width?: number;
    height?: number;
    tone?: 'primary' | 'good' | 'warn' | 'danger';
    label?: string;
    className?: string;
  }>(),
  { width: 140, height: 38, tone: 'primary', label: 'Trend sparkline', className: '' },
);

const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

const STROKE_VAR = {
  primary: 'var(--hf-primary)',
  good: 'var(--hf-success)',
  warn: 'var(--hf-warning)',
  danger: 'var(--hf-destructive)',
};

const geo = computed(() => computeSparklineGeometry(props.values, props.width, props.height));
const stroke = computed(() => STROKE_VAR[props.tone]);
</script>

<template>
  <svg
    data-slot="sparkline"
    :viewBox="`0 0 ${width} ${height}`"
    :width="className ? undefined : width"
    :height="className ? undefined : height"
    role="img"
    :aria-label="label"
    :class="`overflow-visible ${className}`"
  >
    <defs>
      <linearGradient :id="`spark-${uid}`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="stroke" stop-opacity="0.28" />
        <stop offset="100%" :stop-color="stroke" stop-opacity="0.01" />
      </linearGradient>
    </defs>
    <path v-if="geo.areaPath" :d="geo.areaPath" :fill="`url(#spark-${uid})`" />
    <path v-if="geo.linePath" :d="geo.linePath" fill="none" :stroke="stroke" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
    <template v-if="values.length > 0">
      <circle :cx="geo.lastX" :cy="geo.lastY" r="5.5" :fill="stroke" opacity="0.2" />
      <circle :cx="geo.lastX" :cy="geo.lastY" r="3" fill="var(--hf-surface)" :stroke="stroke" stroke-width="2" />
    </template>
  </svg>
</template>
