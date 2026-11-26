<script setup lang="ts">
import { computed } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { buildQueryKey, executeQuery, type WidgetSpec } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Flag from '../l1-atoms/Flag.vue';
import Meter, { type MeterSegment } from '../l1-atoms/Meter.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import Sparkline from '../l1-atoms/Sparkline.vue';
import CalendarHeatmap from '../l2-molecules/CalendarHeatmap.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import Gauge from '../l2-molecules/Gauge.vue';
import Timeline, { type TimelineEventSpec } from '../l2-molecules/Timeline.vue';

export type TelemetrySpec = Extract<WidgetSpec, { type: 'telemetry' }>;

interface TelemetryPayload {
  resilienceScore: number;
  sparklines: { label: string; value: string; delta: string; tone: 'primary' | 'good' | 'warn' | 'danger'; series: number[] }[];
  meterSegments: MeterSegment[];
  regions: { code: string; label: string; users: number; score: number }[];
  heatmap: { date: string; count: number }[];
  timeline: TimelineEventSpec[];
}

const props = defineProps<{
  spec: TelemetrySpec;
  workspaceId: string;
}>();

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId)),
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<TelemetryPayload>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="telemetry" />
  <ErrorCard
    v-else-if="query.isError.value"
    :title="spec.title ?? 'Telemetry failed'"
    :message="query.error.value?.message ?? 'Failed to load telemetry'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <div v-else-if="query.data.value" data-telemetry-widget="true" class="space-y-4">
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <CardSurface elevated class-name="flex flex-col items-center justify-center lg:col-span-4">
        <Gauge
          :value="query.data.value.resilienceScore"
          label="Human Resilience Index"
          unit="/ 100"
          :tone="query.data.value.resilienceScore >= 80 ? 'good' : 'primary'"
        />
      </CardSurface>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
        <CardSurface
          v-for="sp in query.data.value.sparklines"
          :key="sp.label"
          elevated
          class-name="flex flex-col justify-between gap-2"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-medium text-muted-foreground">{{ sp.label }}</span>
            <Badge :tone="sp.tone">{{ sp.delta }}</Badge>
          </div>
          <div class="text-2xl font-bold tracking-tight tabular-nums text-foreground">{{ sp.value }}</div>
          <Sparkline :values="sp.series" :width="220" :height="48" :tone="sp.tone" :label="sp.label" class-name="h-12 w-full" />
        </CardSurface>
      </div>
    </div>

    <CardSurface elevated class-name="space-y-2">
      <h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Simulation Outcome Distribution
      </h3>
      <Meter :segments="query.data.value.meterSegments" />
    </CardSurface>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <CardSurface elevated class-name="space-y-3 lg:col-span-5">
        <h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Regional Readiness (Inline SVG Flags)
        </h3>
        <div class="divide-y divide-border">
          <div v-for="r in query.data.value.regions" :key="r.code" class="flex items-center justify-between gap-2 py-2 text-xs">
            <div class="flex items-center gap-2.5 min-w-0">
              <Flag :code="r.code" size="sm" />
              <div class="min-w-0">
                <div class="truncate font-medium text-foreground">{{ r.label }}</div>
                <div class="text-[11px] text-muted-foreground">{{ r.users.toLocaleString() }} recipients</div>
              </div>
            </div>
            <Badge :tone="r.score >= 80 ? 'good' : 'warn'">{{ r.score }}/100</Badge>
          </div>
        </div>
      </CardSurface>

      <CardSurface elevated class-name="space-y-4 lg:col-span-7">
        <CalendarHeatmap :cells="query.data.value.heatmap" title="28-Day Simulation & ESA Activity" />
        <div class="border-t border-border pt-3">
          <h4 class="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Live Telemetry Feed
          </h4>
          <Timeline :events="query.data.value.timeline" />
        </div>
      </CardSurface>
    </div>
  </div>
</template>
