<script setup lang="ts">
import { computed } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { buildQueryKey, executeQuery, type WidgetSpec } from '@ui-forge/contracts';
import Skeleton from '../l1-atoms/Skeleton.vue';
import StatTile from '../l2-molecules/StatTile.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';

export type KpiSpec = Extract<WidgetSpec, { type: 'kpi-grid' }>;

const props = defineProps<{
  spec: KpiSpec;
  workspaceId: string;
}>();

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId)),
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<Record<string, unknown>>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});

const colClass = computed(() =>
  props.spec.columns === 2
    ? 'sm:grid-cols-2'
    : props.spec.columns === 3
      ? 'sm:grid-cols-3'
      : 'sm:grid-cols-2 lg:grid-cols-4',
);

function formatMetric(value: unknown, format: 'number' | 'percent' | 'score'): string {
  const num = Number(value);
  if (Number.isNaN(num)) return '—';
  if (format === 'percent') return `${num.toFixed(1)}%`;
  if (format === 'score') return `${num} / 100`;
  return num.toLocaleString();
}
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="kpi-row" />
  <ErrorCard
    v-else-if="query.isError.value"
    title="Failed to load KPIs"
    :message="query.error.value?.message ?? 'Unknown error'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <div v-else-if="query.data.value" :class="`grid grid-cols-1 gap-4 ${colClass}`">
    <StatTile
      v-for="metric in spec.metrics"
      :key="metric.key"
      :label="metric.label"
      :value="formatMetric(query.data.value[metric.key], metric.format)"
      :delta="metric.deltaKey && query.data.value[metric.deltaKey] ? String(query.data.value[metric.deltaKey]) : undefined"
      :tone="metric.tone"
    />
  </div>
</template>
