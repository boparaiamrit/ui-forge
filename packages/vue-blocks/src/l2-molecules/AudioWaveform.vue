<script setup lang="ts">
import { computed } from 'vue';
import { computeWaveformBars } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    active: boolean;
    muted?: boolean;
    phase?: number;
    label?: string;
  }>(),
  { muted: false, phase: 0, label: 'Voice audio waveform' },
);

const w = 320;
const h = 56;
const bars = computed(() => computeWaveformBars(props.phase, props.active, props.muted, 32));
const step = computed(() => w / bars.value.length);
</script>

<template>
  <div data-slot="audio-waveform" class="rounded-lg border border-border bg-surface-muted/40 px-3 py-2">
    <svg :viewBox="`0 0 ${w} ${h}`" class="h-14 w-full" role="img" :aria-label="label">
      <rect
        v-for="(pct, idx) in bars"
        :key="idx"
        :x="idx * step + 2"
        :y="Math.round((h - Math.max(4, Math.round((pct / 100) * (h - 8)))) / 2)"
        :width="Math.max(3, step - 4)"
        :height="Math.max(4, Math.round((pct / 100) * (h - 8)))"
        rx="2"
        :fill="muted ? 'var(--hf-warning)' : active ? 'var(--hf-primary)' : 'var(--hf-muted-fg)'"
        :fill-opacity="active ? 0.9 : 0.35"
      />
    </svg>
  </div>
</template>
