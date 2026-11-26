<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import {
  buildQueryKey,
  executeQuery,
  type OrgNodeInput,
  type PositionedOrgNode,
  type WidgetSpec,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import OrgChartCanvas from '../l3-compounds/OrgChartCanvas.vue';

export type OrgChartSpec = Extract<WidgetSpec, { type: 'org-chart' }>;

const props = defineProps<{
  spec: OrgChartSpec;
  workspaceId: string;
}>();

const selected = ref<PositionedOrgNode | null>(null);

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId)),
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<{ root: OrgNodeInput }>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="org-chart" />
  <ErrorCard
    v-else-if="query.isError.value"
    :title="spec.title ?? 'Org chart error'"
    :message="query.error.value?.message ?? 'Failed to load org tree'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <CardSurface v-else-if="query.data.value" elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <Badge tone="primary">Zero-Dep Reingold-Tilford Tree (Replaces d3-hierarchy)</Badge>
    </div>

    <OrgChartCanvas
      :root="query.data.value.root"
      :selected-id="selected ? selected.id : query.data.value.root.id"
      @select-node="selected = $event"
    />

    <div
      v-if="selected"
      data-org-inspector="true"
      class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted/40 px-3 py-2 text-xs"
    >
      <div class="flex items-center gap-2">
        <strong class="text-foreground">{{ selected.name }}</strong>
        <span class="text-muted-foreground">{{ selected.role }} · {{ selected.department }}</span>
      </div>
      <Badge :tone="selected.riskScore >= 60 ? 'danger' : selected.riskScore >= 40 ? 'warn' : 'good'">
        Human Risk Score: {{ selected.riskScore }}/100
      </Badge>
    </div>
  </CardSurface>
</template>
