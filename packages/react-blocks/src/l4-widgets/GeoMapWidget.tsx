import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  buildQueryKey,
  executeQuery,
  quantizeGeoRegions,
  type GeoMetricPoint,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Skeleton } from '../l1-atoms/Skeleton';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { WorldMapCanvas } from '../l3-compounds/WorldMapCanvas';

export type GeoMapSpec = Extract<WidgetSpec, { type: 'geo-map' }>;

export interface GeoMapWidgetProps {
  spec: GeoMapSpec;
  workspaceId: string;
}

export function GeoMapWidget({ spec, workspaceId }: GeoMapWidgetProps) {
  const [selectedCode, setSelectedCode] = React.useState<string>('AE');

  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId),
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<{ metrics: GeoMetricPoint[] }>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        signal,
      }),
  });

  if (query.isPending) return <Skeleton variant="geo-map" />;
  if (query.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Geo map error'}
        message={query.error.message}
        widgetId={spec.id}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const regions = quantizeGeoRegions(query.data.metrics);

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
        <Badge tone="primary">{query.data.metrics.length} active regions (Zero-Dep SVG)</Badge>
      </div>

      <WorldMapCanvas
        regions={regions}
        metricLabel={spec.metricLabel}
        selectedCode={selectedCode}
        onSelectRegion={setSelectedCode}
      />
    </CardSurface>
  );
}
