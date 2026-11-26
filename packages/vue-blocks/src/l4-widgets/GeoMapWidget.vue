<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import {
  buildQueryKey,
  executeQuery,
  quantizeGeoRegions,
  type GeoMetricPoint,
  type WidgetSpec,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import WorldMapCanvas from '../l3-compounds/WorldMapCanvas.vue';

export type GeoMapSpec = Extract<WidgetSpec, { type: 'geo-map' }>;

const props = defineProps<{
  spec: GeoMapSpec;
  workspaceId: string;
}>();

const selectedCode = ref('AE');

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId)),
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<{ metrics: GeoMetricPoint[] }>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});

const regions = computed(() =>
  query.data.value ? quantizeGeoRegions(query.data.value.metrics) : [],
);
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="geo-map" />
  <ErrorCard
    v-else-if="query.isError.value"
    :title="spec.title ?? 'Geo map error'"
    :message="query.error.value?.message ?? 'Failed to load geo metrics'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <CardSurface v-else-if="query.data.value" elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <Badge tone="primary">{{ query.data.value.metrics.length }} active regions (Zero-Dep SVG)</Badge>
    </div>

    <WorldMapCanvas
      :regions="regions"
      :metric-label="spec.metricLabel"
      :selected-code="selectedCode"
      @select-region="selectedCode = $event"
    />
  </CardSurface>
</template>
