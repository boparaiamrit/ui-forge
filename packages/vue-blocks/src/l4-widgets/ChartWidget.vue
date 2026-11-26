<script setup lang="ts">
import { computed } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { buildQueryKey, executeQuery, type WidgetSpec } from '@ui-forge/contracts';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import ChartCanvas from '../l3-compounds/ChartCanvas.vue';

export type ChartSpec = Extract<WidgetSpec, { type: 'chart' }>;

const props = withDefaults(
  defineProps<{
    spec: ChartSpec;
    workspaceId: string;
    dark?: boolean;
  }>(),
  { dark: false },
);

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId)),
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<Record<string, unknown>[]>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="chart" />
  <ErrorCard
    v-else-if="query.isError.value"
    :title="spec.title ?? 'Chart failed'"
    :message="query.error.value?.message ?? 'Unknown error'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <CardSurface v-else-if="query.data.value" elevated class-name="space-y-3">
    <div v-if="spec.title || spec.subtitle" class="space-y-0.5">
      <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
      <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
    </div>
    <ChartCanvas
      :chart-type="spec.chartType"
      :data="query.data.value"
      :category-key="spec.categoryKey"
      :series="spec.series"
      :height-px="spec.heightPx"
      :dark="dark"
    />
  </CardSurface>
</template>
