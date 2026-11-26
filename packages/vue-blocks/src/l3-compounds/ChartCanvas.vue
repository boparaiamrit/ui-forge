<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import {
  CHART_SERIES_VARS,
  computeCartesianChart,
  computeDonutSlices,
  computeFunnelStages,
  formatCompactNumber,
} from '@ui-forge/contracts';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

export interface ChartSeriesSpec {
  key: string;
  label: string;
  color?: string;
}

const props = withDefaults(
  defineProps<{
    chartType: 'line' | 'bar' | 'area' | 'donut' | 'funnel';
    data: readonly Record<string, unknown>[];
    categoryKey: string;
    series: readonly ChartSeriesSpec[];
    heightPx: number;
    dark?: boolean;
  }>(),
  { dark: false },
);

const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
const hiddenKeys = ref<string[]>([]);
const activeIdx = ref<number | null>(null);
const asTable = ref(false);

const primaryKey = computed(() => (props.series[0] ? props.series[0].key : 'value'));

function toggleSeries(key: string) {
  hiddenKeys.value = hiddenKeys.value.includes(key)
    ? hiddenKeys.value.filter((k) => k !== key)
    : [...hiddenKeys.value, key];
}

const cartesian = computed(() =>
  props.chartType === 'line' || props.chartType === 'bar' || props.chartType === 'area'
    ? computeCartesianChart(props.data, props.categoryKey, props.series, hiddenKeys.value, 640, Math.max(200, props.heightPx))
    : null,
);

const donut = computed(() =>
  props.chartType === 'donut' ? computeDonutSlices(props.data, props.categoryKey, primaryKey.value) : null,
);

const funnel = computed(() =>
  props.chartType === 'funnel'
    ? computeFunnelStages(props.data, props.categoryKey, primaryKey.value, 560, Math.max(190, props.heightPx - 20))
    : null,
);

const activeRow = computed(() =>
  activeIdx.value !== null && props.data[activeIdx.value] ? props.data[activeIdx.value] : null,
);

function swatchColor(s: ChartSeriesSpec, idx: number): string {
  return s.color ? s.color : CHART_SERIES_VARS[idx % CHART_SERIES_VARS.length]!;
}

function onKeyNav(e: KeyboardEvent) {
  if (props.data.length === 0) return;
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    activeIdx.value = activeIdx.value === null ? 0 : (activeIdx.value + 1) % props.data.length;
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    activeIdx.value =
      activeIdx.value === null ? props.data.length - 1 : (activeIdx.value - 1 + props.data.length) % props.data.length;
  } else if (e.key === 'Escape') {
    activeIdx.value = null;
  }
}
</script>

<template>
  <figure class="space-y-2.5" :data-chart-type="chartType">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <template v-if="cartesian">
          <button
            v-for="(s, idx) in series"
            :key="s.key"
            type="button"
            :aria-pressed="!hiddenKeys.includes(s.key)"
            :class="`inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium transition-opacity cursor-pointer ${hiddenKeys.includes(s.key) ? 'opacity-40 line-through' : 'bg-surface text-foreground'}`"
            @click="toggleSeries(s.key)"
          >
            <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: swatchColor(s, idx) }" />
            {{ s.label }}
          </button>
        </template>
      </div>
      <Button
        size="sm"
        hierarchy="tertiary"
        :aria-label="asTable ? 'Show chart view' : 'Show data table'"
        class-name="h-7 px-2 text-[11px]"
        @click="asTable = !asTable"
      >
        <Icon :name="asTable ? 'bar-chart' : 'table'" :size="13" />
        {{ asTable ? 'Chart' : 'Data Table' }}
      </Button>
    </div>

    <div v-if="asTable" class="overflow-x-auto rounded-md border border-border">
      <table class="w-full border-collapse text-xs">
        <thead class="bg-surface-muted/60 text-muted-foreground">
          <tr class="border-b border-border">
            <th class="px-3 py-2 text-start font-medium">{{ categoryKey }}</th>
            <th v-for="s in series" :key="s.key" class="px-3 py-2 text-end font-medium">{{ s.label }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          <tr v-for="(row, idx) in data" :key="idx">
            <td class="px-3 py-1.5 font-medium text-foreground">{{ String(row[categoryKey] ?? '') }}</td>
            <td v-for="s in series" :key="s.key" class="px-3 py-1.5 text-end tabular-nums text-muted-foreground">
              {{ Number(row[s.key] ?? 0).toLocaleString() }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else-if="cartesian" class="relative" :style="{ minHeight: `${heightPx}px` }">
      <svg
        data-chart-svg="true"
        role="img"
        :aria-label="`${chartType} chart`"
        tabindex="0"
        :viewBox="`0 0 ${cartesian.width} ${cartesian.height}`"
        class="w-full overflow-visible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        :style="{ height: `${heightPx}px` }"
        @keydown="onKeyNav"
        @mouseleave="activeIdx = null"
      >
        <defs>
          <linearGradient v-for="s in cartesian.series" :key="s.key" :id="`ch-${uid}-${s.key}`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="s.color" :stop-opacity="chartType === 'bar' ? 0.96 : chartType === 'area' ? 0.3 : 0.14" />
            <stop offset="100%" :stop-color="s.color" :stop-opacity="chartType === 'bar' ? 0.72 : 0.01" />
          </linearGradient>
        </defs>
        <g v-for="tick in cartesian.ticks" :key="tick.value">
          <line :x1="cartesian.plotLeft" :x2="cartesian.plotRight" :y1="tick.y" :y2="tick.y" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="3 3" />
          <text :x="cartesian.plotLeft - 8" :y="tick.y + 4" text-anchor="end" font-size="10" fill="currentColor" opacity="0.62">
            {{ tick.label }}
          </text>
        </g>

        <line
          v-if="activeIdx !== null && cartesian.xCenters[activeIdx] !== undefined"
          :x1="cartesian.xCenters[activeIdx]"
          :x2="cartesian.xCenters[activeIdx]"
          :y1="cartesian.plotTop"
          :y2="cartesian.plotBottom"
          stroke="currentColor"
          stroke-opacity="0.35"
          stroke-dasharray="2 2"
        />

        <g v-for="s in cartesian.series" :key="s.key">
          <template v-if="chartType === 'bar'">
            <rect
              v-for="(bar, bIdx) in s.bars"
              :key="bIdx"
              :x="bar.x"
              :y="bar.y"
              :width="bar.width"
              :height="bar.height"
              rx="4"
              :fill="`url(#ch-${uid}-${s.key})`"
              :fill-opacity="activeIdx === null || activeIdx === bIdx ? 1 : 0.45"
              @mouseenter="activeIdx = bIdx"
            />
          </template>
          <template v-else>
            <path :d="s.areaPath" :fill="`url(#ch-${uid}-${s.key})`" />
            <path :d="s.linePath" fill="none" :stroke="s.color" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
            <circle
              v-for="(pt, pIdx) in s.points"
              :key="pIdx"
              :cx="pt.x"
              :cy="pt.y"
              :r="activeIdx === pIdx ? 5.5 : 3.2"
              fill="var(--hf-surface, #fff)"
              :stroke="s.color"
              :stroke-width="activeIdx === pIdx ? 2.5 : 2"
              @mouseenter="activeIdx = pIdx"
            />
          </template>
        </g>

        <g v-for="(cat, idx) in cartesian.categories" :key="`${cat}-${idx}`" @mouseenter="activeIdx = idx">
          <text
            :x="cartesian.xCenters[idx]"
            :y="cartesian.plotBottom + 18"
            text-anchor="middle"
            font-size="10"
            fill="currentColor"
            :opacity="activeIdx === idx ? 1 : 0.65"
            :font-weight="activeIdx === idx ? 600 : 400"
          >
            {{ cat }}
          </text>
        </g>
      </svg>
    </div>

    <div v-else-if="donut" class="flex flex-wrap items-center justify-center gap-6 py-2">
      <svg data-chart-svg="true" role="img" aria-label="donut chart" viewBox="0 0 220 220" class="h-52 w-52 shrink-0">
        <path
          v-for="(sl, idx) in donut.slices"
          :key="sl.label"
          :d="sl.path"
          :fill="sl.color"
          :opacity="activeIdx === null || activeIdx === idx ? 1 : 0.45"
          @mouseenter="activeIdx = idx"
          @mouseleave="activeIdx = null"
        />
        <text x="110" y="106" text-anchor="middle" font-size="18" font-weight="700" fill="currentColor">
          {{ formatCompactNumber(donut.total) }}
        </text>
        <text x="110" y="124" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.62">Total</text>
      </svg>
      <ul class="space-y-1.5 text-xs">
        <li
          v-for="(sl, idx) in donut.slices"
          :key="sl.label"
          class="flex items-center gap-2"
          @mouseenter="activeIdx = idx"
          @mouseleave="activeIdx = null"
        >
          <span class="h-2.5 w-2.5 rounded-sm" :style="{ backgroundColor: sl.color }" />
          <span class="font-medium text-foreground">{{ sl.label }}</span>
          <span class="tabular-nums text-muted-foreground">{{ sl.value.toLocaleString() }} ({{ sl.percent }}%)</span>
        </li>
      </ul>
    </div>

    <svg
      v-else-if="funnel"
      data-chart-svg="true"
      role="img"
      aria-label="funnel chart"
      :viewBox="`0 0 560 ${Math.max(190, heightPx - 20)}`"
      class="w-full"
      :style="{ height: `${heightPx}px` }"
    >
      <g
        v-for="(stage, idx) in funnel"
        :key="stage.label"
        @mouseenter="activeIdx = idx"
        @mouseleave="activeIdx = null"
      >
        <line
          v-if="stage.detached"
          x1="120"
          x2="440"
          :y1="stage.yCenter - 22"
          :y2="stage.yCenter - 22"
          stroke="currentColor"
          stroke-opacity="0.16"
          stroke-dasharray="4 4"
        />
        <path :d="stage.path" :fill="stage.color" :fill-opacity="activeIdx === null || activeIdx === idx ? 0.92 : 0.45" />
        <text x="8" :y="stage.yCenter + 4" text-anchor="start" font-size="11" font-weight="600" fill="currentColor">
          {{ stage.label }}
        </text>
        <text x="552" :y="stage.yCenter + 4" text-anchor="end" font-size="11" font-weight="600" fill="currentColor" opacity="0.85">
          {{ stage.value.toLocaleString() }} ({{ stage.percentOfFirst }}%)
        </text>
      </g>
    </svg>

    <figcaption v-if="activeRow && !asTable" class="flex flex-wrap items-center gap-3 rounded-md border border-border bg-surface-muted/50 px-3 py-1.5 text-xs">
      <span class="font-semibold text-foreground">{{ String(activeRow[categoryKey] ?? '') }}</span>
      <span v-for="s in series" :key="s.key" class="tabular-nums text-muted-foreground">
        {{ s.label }}: <strong class="text-foreground">{{ Number(activeRow[s.key] ?? 0).toLocaleString() }}</strong>
      </span>
    </figcaption>
  </figure>
</template>
