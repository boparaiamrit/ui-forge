<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  WORLD_GLOBE_OUTLINE,
  WORLD_GRATICULES,
  type QuantizedGeoRegion,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Flag from '../l1-atoms/Flag.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    regions: readonly QuantizedGeoRegion[];
    metricLabel: string;
    selectedCode?: string | null;
  }>(),
  { selectedCode: null },
);

const emit = defineEmits<{ selectRegion: [code: string] }>();

const HEAT_OPACITY = [0.22, 0.42, 0.62, 0.82, 0.98] as const;
const hoveredCode = ref<string | null>(null);
const asTable = ref(false);

const active = computed(() => {
  const code = hoveredCode.value ?? props.selectedCode ?? 'AE';
  return props.regions.find((r) => r.code === code) ?? props.regions[0] ?? null;
});

const ordered = computed(() => [
  ...props.regions.filter((r) => r.value <= 0),
  ...props.regions.filter((r) => r.value > 0),
]);

const tooltipPos = computed(() => {
  const a = active.value;
  if (!a) return { x: 0, y: 0 };
  return {
    x: a.cx > 760 ? a.cx - 178 : a.cx + 14,
    y: Math.max(16, Math.min(430, a.cy - 28)),
  };
});
</script>

<template>
  <div data-slot="world-map" class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2 text-[11px] text-muted-foreground">
        <span>Low</span>
        <div class="flex items-center gap-1">
          <span
            v-for="(op, idx) in HEAT_OPACITY"
            :key="idx"
            class="h-2.5 w-5 rounded-xs"
            :style="{ backgroundColor: 'var(--hf-primary, #1d4ed8)', opacity: op }"
          />
        </div>
        <span>High ({{ metricLabel }}) · Natural Earth 110m</span>
      </div>
      <Button size="sm" hierarchy="tertiary" class-name="h-7 px-2 text-[11px]" @click="asTable = !asTable">
        <Icon :name="asTable ? 'map' : 'table'" :size="13" />
        {{ asTable ? 'Map View' : 'Data Table' }}
      </Button>
    </div>

    <div v-if="asTable" class="overflow-x-auto rounded-md border border-border">
      <table class="w-full border-collapse text-xs">
        <thead class="bg-surface-muted/70 text-muted-foreground">
          <tr class="border-b border-border">
            <th class="px-3 py-2 text-start font-medium">Region</th>
            <th class="px-3 py-2 text-end font-medium">{{ metricLabel }}</th>
            <th class="px-3 py-2 text-start font-medium">Details</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          <tr v-for="r in regions.filter((x) => x.value > 0)" :key="r.code">
            <td class="px-3 py-1.5 flex items-center gap-2">
              <Flag :code="r.code" size="xs" decorative />
              <span class="font-medium text-foreground">{{ r.name }}</span>
            </td>
            <td class="px-3 py-1.5 text-end font-semibold tabular-nums">{{ r.value }}</td>
            <td class="px-3 py-1.5 text-muted-foreground">{{ r.secondaryLabel ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="overflow-hidden rounded-xl border border-border bg-surface-muted/20 p-2">
      <svg data-world-map-svg="true" viewBox="0 16 1000 456" class="w-full h-[360px]" role="img" :aria-label="`Global choropleth map: ${metricLabel}`">
        <path :d="WORLD_GLOBE_OUTLINE" fill="var(--hf-primary, #1d4ed8)" fill-opacity="0.035" stroke="var(--hf-border, #cbd5e1)" stroke-width="1" />
        <path
          v-for="(d, idx) in WORLD_GRATICULES"
          :key="idx"
          :d="d"
          fill="none"
          stroke="currentColor"
          stroke-opacity="0.07"
          stroke-width="0.7"
          stroke-dasharray="2.5 3.5"
        />
        <g
          v-for="r in ordered"
          :key="r.code"
          :data-geo-region="r.code"
          class="cursor-pointer"
          @mouseenter="hoveredCode = r.code"
          @mouseleave="hoveredCode = null"
          @click="emit('selectRegion', r.code)"
        >
          <path
            :d="r.path"
            :fill="r.value > 0 ? 'var(--hf-primary, #1d4ed8)' : 'currentColor'"
            :fill-opacity="r.value > 0 ? HEAT_OPACITY[r.level] : active?.code === r.code ? 0.24 : 0.13"
            :stroke="active?.code === r.code ? 'var(--hf-fg, #0f172a)' : 'var(--hf-surface, #ffffff)'"
            :stroke-width="active?.code === r.code ? 1.5 : 0.6"
            stroke-linejoin="round"
          />
          <circle v-if="r.value > 0" :cx="r.cx" :cy="r.cy" r="10" fill="transparent" />
          <circle
            v-if="r.value > 0 && active?.code === r.code"
            :cx="r.cx"
            :cy="r.cy"
            r="10.5"
            fill="var(--hf-primary, #1d4ed8)"
            fill-opacity="0.22"
          />
          <circle
            v-if="r.value > 0"
            :cx="r.cx"
            :cy="r.cy"
            :r="active?.code === r.code ? 4.4 : 2.8"
            fill="#ffffff"
            stroke="var(--hf-primary, #1d4ed8)"
            stroke-width="1.6"
          />
        </g>
        <g v-if="active" class="pointer-events-none" :transform="`translate(${tooltipPos.x}, ${tooltipPos.y})`">
          <rect width="166" height="36" rx="8" fill="var(--hf-surface, #ffffff)" stroke="var(--hf-border, #cbd5e1)" stroke-width="1" />
          <text x="10" y="15" font-size="10.5" font-weight="700" fill="var(--hf-fg, #0f172a)">{{ active.name.slice(0, 21) }}</text>
          <text x="10" y="28" font-size="9.5" fill="var(--hf-muted-fg, #475569)">{{ active.value > 0 ? `${metricLabel}: ${active.value}` : 'No active simulation' }}</text>
        </g>
      </svg>
    </div>

    <div v-if="active" data-geo-callout="true" class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted/40 px-3 py-2 text-xs">
      <div class="flex items-center gap-2">
        <Flag :code="active.code" size="sm" />
        <strong class="text-foreground">{{ active.name }}</strong>
        <span class="text-muted-foreground">{{ active.secondaryLabel ?? 'Monitored region' }}</span>
      </div>
      <Badge :tone="active.value >= 75 ? 'warn' : 'primary'">{{ metricLabel }}: {{ active.value }}</Badge>
    </div>
  </div>
</template>
