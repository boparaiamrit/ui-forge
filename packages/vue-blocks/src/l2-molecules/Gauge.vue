<script setup lang="ts">
import { computed, useId } from 'vue';
import { computeGaugeGeometry } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';

const props = withDefaults(
  defineProps<{
    value: number;
    min?: number;
    max?: number;
    label?: string;
    unit?: string;
    tone?: 'primary' | 'good' | 'warn' | 'danger';
  }>(),
  { min: 0, max: 100, label: 'Score', unit: '/ 100', tone: 'good' },
);

const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

const STROKE_MAP = {
  primary: 'var(--hf-primary)',
  good: 'var(--hf-success)',
  warn: 'var(--hf-warning)',
  danger: 'var(--hf-destructive)',
};

const STATUS_LABEL = {
  primary: 'Active',
  good: 'Healthy',
  warn: 'Elevated',
  danger: 'Critical',
};

const geo = computed(() => computeGaugeGeometry(props.value, props.min, props.max));
const stroke = computed(() => STROKE_MAP[props.tone]);
const isPercent = computed(() => props.unit.trim() === '%');
</script>

<template>
  <div data-slot="gauge" class="flex min-h-[168px] flex-col items-center justify-center gap-1.5">
    <svg viewBox="0 0 220 172" class="h-[156px] w-[204px] overflow-visible" role="img" :aria-label="`${label}: ${value} ${unit}`">
      <defs>
        <linearGradient :id="`gauge-grad-${uid}`" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" :stop-color="stroke" stop-opacity="0.65" />
          <stop offset="100%" :stop-color="stroke" stop-opacity="1" />
        </linearGradient>
      </defs>

      <path :d="geo.outerRingPath" fill="none" stroke="var(--hf-border)" stroke-width="1" stroke-dasharray="2 3" opacity="0.7" />
      <path :d="geo.trackPath" fill="none" stroke="var(--hf-surface-muted)" stroke-width="12" stroke-linecap="round" />

      <line
        v-for="(tk, idx) in geo.ticks"
        :key="idx"
        :x1="tk.x1"
        :y1="tk.y1"
        :x2="tk.x2"
        :y2="tk.y2"
        :stroke="tk.active ? stroke : 'var(--hf-muted-foreground)'"
        :stroke-width="tk.major ? 1.8 : 1"
        stroke-linecap="round"
        :opacity="tk.active ? (tk.major ? 0.9 : 0.45) : tk.major ? 0.35 : 0.18"
      />

      <template v-if="geo.arcPath">
        <path :d="geo.arcPath" fill="none" :stroke="stroke" stroke-width="18" stroke-linecap="round" opacity="0.14" />
        <path :d="geo.arcPath" fill="none" :stroke="`url(#gauge-grad-${uid})`" stroke-width="12" stroke-linecap="round" />
        <circle :cx="geo.needleX" :cy="geo.needleY" r="9" :fill="stroke" opacity="0.2" />
        <circle :cx="geo.needleX" :cy="geo.needleY" r="5.5" fill="var(--hf-surface)" :stroke="stroke" stroke-width="3" />
      </template>

      <text x="110" y="106" text-anchor="middle" class="fill-foreground text-[34px] font-bold tracking-tight tabular-nums">
        {{ value }}<tspan v-if="isPercent" class="fill-muted-foreground text-base font-semibold">%</tspan>
      </text>
      <text v-if="!isPercent" x="110" y="126" text-anchor="middle" class="fill-muted-foreground text-[11px] font-medium tabular-nums">
        {{ unit }}
      </text>
      <text v-else x="110" y="125" text-anchor="middle" class="fill-muted-foreground text-[10px] font-semibold uppercase tracking-wider">
        {{ STATUS_LABEL[tone] }}
      </text>

      <text :x="geo.minPos.x" :y="geo.minPos.y" text-anchor="middle" class="fill-muted-foreground text-[10px] tabular-nums" opacity="0.75">
        {{ min }}
      </text>
      <text :x="geo.maxPos.x" :y="geo.maxPos.y" text-anchor="middle" class="fill-muted-foreground text-[10px] tabular-nums" opacity="0.75">
        {{ max }}
      </text>
    </svg>

    <div class="flex items-center gap-2">
      <span class="text-xs font-semibold text-foreground">{{ label }}</span>
      <Badge v-if="!isPercent" :tone="tone">{{ STATUS_LABEL[tone] }}</Badge>
    </div>
  </div>
</template>
