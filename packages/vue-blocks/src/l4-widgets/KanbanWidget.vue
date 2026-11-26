<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  buildQueryKey,
  emitToast,
  executeMutation,
  executeQuery,
  hasPermission,
  moveSortableItem,
  type RoleProfile,
  type SortableColumn,
  type WidgetSpec,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import SortableBoard from '../l3-compounds/SortableBoard.vue';

export type KanbanSpec = Extract<WidgetSpec, { type: 'kanban' }>;

interface KanbanResponse {
  columns: SortableColumn[];
}

const props = withDefaults(
  defineProps<{
    spec: KanbanSpec;
    workspaceId: string;
    role?: RoleProfile;
  }>(),
  { role: 'admin' },
);

const queryClient = useQueryClient();
const wipWarning = ref('');
const busyItemId = ref<string | null>(null);
const queryKey = computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId));
const canEdit = computed(() => hasPermission(props.spec.permission, props.role));

const query = useQuery({
  queryKey,
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<KanbanResponse>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});

const moveMutation = useMutation({
  mutationFn: ({ itemId, toColumnId }: { itemId: string; toColumnId: string }) =>
    executeMutation({
      endpoint: props.spec.moveEndpoint,
      method: 'POST',
      workspaceId: props.workspaceId,
      payload: { itemId, toColumnId },
    }),
  onMutate: async ({ itemId, toColumnId }) => {
    wipWarning.value = '';
    busyItemId.value = itemId;
    await queryClient.cancelQueries({ queryKey: queryKey.value });
    const previous = queryClient.getQueryData<KanbanResponse>(queryKey.value);
    if (previous) {
      const res = moveSortableItem(previous.columns, itemId, toColumnId);
      if (res.ok) {
        queryClient.setQueryData<KanbanResponse>(queryKey.value, { columns: res.columns });
      }
    }
    return { previous };
  },
  onSuccess: (res) => {
    emitToast({ tone: 'good', title: 'Card moved', description: res.message });
  },
  onError: (err, _vars, ctx) => {
    if (ctx?.previous) queryClient.setQueryData(queryKey.value, ctx.previous);
    wipWarning.value = err.message;
    emitToast({ tone: 'warn', title: 'Move rejected', description: err.message });
  },
  onSettled: async () => {
    busyItemId.value = null;
    await queryClient.invalidateQueries({ queryKey: queryKey.value });
  },
});

function handleMove(itemId: string, toColumnId: string) {
  moveMutation.mutate({ itemId, toColumnId });
}
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="kanban" />
  <ErrorCard
    v-else-if="query.isError.value"
    :title="spec.title ?? 'Kanban board error'"
    :message="query.error.value?.message ?? 'Failed to load board'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <CardSurface v-else-if="query.data.value" elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <Badge tone="neutral">Drag or use arrows · WIP enforced</Badge>
    </div>

    <div
      v-if="wipWarning"
      role="alert"
      data-kanban-wip-warning="true"
      class="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-medium text-foreground"
    >
      {{ wipWarning }}
    </div>

    <SortableBoard
      :columns="query.data.value.columns"
      :disabled="!canEdit"
      :busy-item-id="busyItemId"
      @move="handleMove"
    />
  </CardSurface>
</template>
