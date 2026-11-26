import { useQuery } from '@tanstack/react-query';
import {
  buildQueryKey,
  executeQuery,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Skeleton } from '../l1-atoms/Skeleton';
import { StatTile } from '../l2-molecules/StatTile';
import { ErrorCard } from '../l2-molecules/ErrorCard';

export type KpiSpec = Extract<WidgetSpec, { type: 'kpi-grid' }>;

export interface KpiGridWidgetProps {
  spec: KpiSpec;
  workspaceId: string;
}

function formatMetric(value: unknown, format: 'number' | 'percent' | 'score'): string {
  const num = Number(value);
  if (Number.isNaN(num)) return '—';
  if (format === 'percent') return `${num.toFixed(1)}%`;
  if (format === 'score') return `${num} / 100`;
  return num.toLocaleString();
}

export function KpiGridWidget({ spec, workspaceId }: KpiGridWidgetProps) {
  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId),
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<Record<string, unknown>>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        signal,
      }),
  });

  if (query.isPending) return <Skeleton variant="kpi-row" />;
  if (query.isError) {
    return (
      <ErrorCard
        title="Failed to load KPIs"
        message={query.error.message}
        widgetId={spec.id}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const data = query.data;
  const colClass =
    spec.columns === 2
      ? 'sm:grid-cols-2'
      : spec.columns === 3
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className={`grid grid-cols-1 gap-4 ${colClass}`}>
      {spec.metrics.map((metric) => (
        <StatTile
          key={metric.key}
          label={metric.label}
          value={formatMetric(data[metric.key], metric.format)}
          delta={metric.deltaKey && data[metric.deltaKey] ? String(data[metric.deltaKey]) : undefined}
          tone={metric.tone}
        />
      ))}
    </div>
  );
}
