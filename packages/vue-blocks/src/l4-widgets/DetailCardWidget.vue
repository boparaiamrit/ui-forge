<script setup lang="ts">
import { computed } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import {
  buildQueryKey,
  executeQuery,
  formatInWorkspaceTimeZone,
  type WidgetSpec,
} from '@ui-forge/contracts';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Badge from '../l1-atoms/Badge.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';

export type DetailCardSpec = Extract<WidgetSpec, { type: 'detail-card' }>;

const props = defineProps<{
  spec: DetailCardSpec;
  workspaceId: string;
  timeZone: string;
  params?: Record<string, string>;
}>();

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId, props.params)),
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<Record<string, unknown>>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      params: props.params,
      signal,
    }),
});
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="detail" />
  <ErrorCard
    v-else-if="query.isError.value"
    :title="spec.title ?? 'Detail error'"
    :message="query.error.value?.message ?? 'Unknown error'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <CardSurface v-else-if="query.data.value" elevated class-name="space-y-4">
    <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
    <dl class="divide-y divide-border">
      <div
        v-for="field in spec.fields"
        :key="field.key"
        class="flex items-center justify-between gap-3 py-2.5 text-xs"
      >
        <dt class="text-muted-foreground">{{ field.label }}</dt>
        <dd class="font-medium text-foreground text-end">
          <Badge v-if="field.kind === 'badge'" tone="primary">
            {{ String(query.data.value[field.key]) }}
          </Badge>
          <span v-else-if="field.kind === 'percent'">
            {{ Number(query.data.value[field.key]).toFixed(1) }}%
          </span>
          <span v-else-if="field.kind === 'date-tz'">
            {{ formatInWorkspaceTimeZone(String(query.data.value[field.key]), timeZone, 'en') }}
          </span>
          <code
            v-else-if="field.kind === 'code'"
            dir="ltr"
            class="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px]"
          >
            {{ String(query.data.value[field.key]) }}
          </code>
          <span v-else>{{ String(query.data.value[field.key]) }}</span>
        </dd>
      </div>
    </dl>
  </CardSurface>
</template>
