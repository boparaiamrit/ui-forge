<script setup lang="ts">
import { computed } from 'vue';
import { encodeQrMatrix } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    value: string;
    sizePx?: number;
    label?: string;
    className?: string;
  }>(),
  { sizePx: 176, label: 'QR Code', className: '' },
);

const qr = computed(() => encodeQrMatrix(props.value));
const quiet = 4;
const total = computed(() => qr.value.size + quiet * 2);

const rects = computed(() => {
  const out: { x: number; y: number }[] = [];
  for (let r = 0; r < qr.value.size; r += 1) {
    const row = qr.value.modules[r]!;
    for (let c = 0; c < qr.value.size; c += 1) {
      if (row[c]) out.push({ x: c + quiet, y: r + quiet });
    }
  }
  return out;
});
</script>

<template>
  <div
    data-slot="qr-code"
    :data-qr-version="qr.version"
    :data-qr-size="qr.size"
    :class="`inline-flex flex-col items-center gap-1.5 rounded-lg border border-border bg-white p-2.5 shadow-2xs ${className}`"
  >
    <svg
      :viewBox="`0 0 ${total} ${total}`"
      :width="sizePx"
      :height="sizePx"
      shape-rendering="crispEdges"
      role="img"
      :aria-label="`${label}: ${value}`"
    >
      <rect x="0" y="0" :width="total" :height="total" fill="#ffffff" />
      <rect v-for="(pt, idx) in rects" :key="idx" :x="pt.x" :y="pt.y" width="1" height="1" fill="#0f172a" />
    </svg>
    <span class="max-w-[180px] truncate font-mono text-[10px] text-slate-600">
      v{{ qr.version }} · {{ qr.size }}×{{ qr.size }}
    </span>
  </div>
</template>
