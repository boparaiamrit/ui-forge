import { useQuery } from '@tanstack/react-query';
import {
  buildQueryKey,
  executeQuery,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Skeleton } from '../l1-atoms/Skeleton';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { ChartCanvas } from '../l3-compounds/ChartCanvas';

export type ChartSpec = Extract<WidgetSpec, { type: 'chart' }>;

export interface ChartWidgetProps {
  spec: ChartSpec;
  workspaceId: string;
  dark?: boolean;
}

export function ChartWidget({ spec, workspaceId, dark = false }: ChartWidgetProps) {
  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId),
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<Record<string, unknown>[]>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        signal,
      }),
  });

  if (query.isPending) return <Skeleton variant="chart" />;
  if (query.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Chart failed'}
        message={query.error.message}
        widgetId={spec.id}
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <CardSurface elevated className="space-y-3">
      {spec.title || spec.subtitle ? (
        <div className="space-y-0.5">
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
      ) : null}
      <ChartCanvas
        chartType={spec.chartType}
        data={query.data}
        categoryKey={spec.categoryKey}
        series={spec.series}
        heightPx={spec.heightPx}
        dark={dark}
      />
    </CardSurface>
  );
}
