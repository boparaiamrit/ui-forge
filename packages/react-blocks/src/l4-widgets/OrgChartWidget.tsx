import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  buildQueryKey,
  executeQuery,
  type OrgNodeInput,
  type PositionedOrgNode,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Skeleton } from '../l1-atoms/Skeleton';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { OrgChartCanvas } from '../l3-compounds/OrgChartCanvas';

export type OrgChartSpec = Extract<WidgetSpec, { type: 'org-chart' }>;

export interface OrgChartWidgetProps {
  spec: OrgChartSpec;
  workspaceId: string;
}

export function OrgChartWidget({ spec, workspaceId }: OrgChartWidgetProps) {
  const [selected, setSelected] = React.useState<PositionedOrgNode | null>(null);

  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId),
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<{ root: OrgNodeInput }>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        signal,
      }),
  });

  if (query.isPending) return <Skeleton variant="org-chart" />;
  if (query.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Org chart error'}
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
        <Badge tone="primary">Zero-Dep Reingold-Tilford Tree (Replaces d3-hierarchy)</Badge>
      </div>

      <OrgChartCanvas
        root={query.data.root}
        selectedId={selected ? selected.id : query.data.root.id}
        onSelectNode={setSelected}
      />

      {selected ? (
        <div
          data-org-inspector="true"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted/40 px-3 py-2 text-xs"
        >
          <div className="flex items-center gap-2">
            <strong className="text-foreground">{selected.name}</strong>
            <span className="text-muted-foreground">{selected.role} · {selected.department}</span>
          </div>
          <Badge tone={selected.riskScore >= 60 ? 'danger' : selected.riskScore >= 40 ? 'warn' : 'good'}>
            Human Risk Score: {selected.riskScore}/100
          </Badge>
        </div>
      ) : null}
    </CardSurface>
  );
}
