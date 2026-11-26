import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { Badge } from '../l1-atoms/Badge';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Skeleton } from '../l1-atoms/Skeleton';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { SortableBoard } from '../l3-compounds/SortableBoard';

export type KanbanSpec = Extract<WidgetSpec, { type: 'kanban' }>;

export interface KanbanWidgetProps {
  spec: KanbanSpec;
  workspaceId: string;
  role?: RoleProfile;
}

interface KanbanResponse {
  columns: SortableColumn[];
}

export function KanbanWidget({ spec, workspaceId, role = 'admin' }: KanbanWidgetProps) {
  const queryClient = useQueryClient();
  const [wipWarning, setWipWarning] = React.useState('');
  const [busyItemId, setBusyItemId] = React.useState<string | null>(null);
  const queryKey = buildQueryKey(spec.dataSource.queryKey, workspaceId);
  const canEdit = hasPermission(spec.permission, role);

  const query = useQuery({
    queryKey,
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<KanbanResponse>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        signal,
      }),
  });

  const moveMutation = useMutation({
    mutationFn: ({ itemId, toColumnId }: { itemId: string; toColumnId: string }) =>
      executeMutation({
        endpoint: spec.moveEndpoint,
        method: 'POST',
        workspaceId,
        payload: { itemId, toColumnId },
      }),
    onMutate: async ({ itemId, toColumnId }) => {
      setWipWarning('');
      setBusyItemId(itemId);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<KanbanResponse>(queryKey);
      if (previous) {
        const res = moveSortableItem(previous.columns, itemId, toColumnId);
        if (res.ok) {
          queryClient.setQueryData<KanbanResponse>(queryKey, { columns: res.columns });
        }
      }
      return { previous };
    },
    onSuccess: (res) => {
      emitToast({ tone: 'good', title: 'Card moved', description: res.message });
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
      setWipWarning(err.message);
      emitToast({ tone: 'warn', title: 'Move rejected', description: err.message });
    },
    onSettled: async () => {
      setBusyItemId(null);
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  if (query.isPending) return <Skeleton variant="kanban" />;
  if (query.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Kanban board error'}
        message={query.error.message}
        widgetId={spec.id}
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
        <Badge tone="neutral">Drag or use arrows · WIP enforced</Badge>
      </div>

      {wipWarning ? (
        <div
          role="alert"
          data-kanban-wip-warning="true"
          className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-medium text-foreground"
        >
          {wipWarning}
        </div>
      ) : null}

      <SortableBoard
        columns={query.data.columns}
        disabled={!canEdit}
        busyItemId={busyItemId}
        onMove={(itemId, toColumnId) => moveMutation.mutate({ itemId, toColumnId })}
      />
    </CardSurface>
  );
}
