import { useQuery } from '@tanstack/react-query';
import {
  buildQueryKey,
  executeQuery,
  formatInWorkspaceTimeZone,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Badge } from '../l1-atoms/Badge';
import { Skeleton } from '../l1-atoms/Skeleton';
import { ErrorCard } from '../l2-molecules/ErrorCard';

export type DetailCardSpec = Extract<WidgetSpec, { type: 'detail-card' }>;

export interface DetailCardWidgetProps {
  spec: DetailCardSpec;
  workspaceId: string;
  timeZone: string;
  params?: Record<string, string>;
}

export function DetailCardWidget({
  spec,
  workspaceId,
  timeZone,
  params,
}: DetailCardWidgetProps) {
  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId, params),
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<Record<string, unknown>>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        params,
        signal,
      }),
  });

  if (query.isPending) return <Skeleton variant="detail" />;
  if (query.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Detail error'}
        message={query.error.message}
        widgetId={spec.id}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const record = query.data;

  return (
    <CardSurface elevated className="space-y-4">
      {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
      <dl className="divide-y divide-border">
        {spec.fields.map((field) => {
          const val = record[field.key];
          return (
            <div key={field.key} className="flex items-center justify-between gap-3 py-2.5 text-xs">
              <dt className="text-muted-foreground">{field.label}</dt>
              <dd className="font-medium text-foreground text-end">
                {field.kind === 'badge' ? (
                  <Badge tone="primary">{String(val)}</Badge>
                ) : field.kind === 'percent' ? (
                  <span>{Number(val).toFixed(1)}%</span>
                ) : field.kind === 'date-tz' ? (
                  <span>{formatInWorkspaceTimeZone(String(val), timeZone, 'en')}</span>
                ) : field.kind === 'code' ? (
                  <code dir="ltr" className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px]">
                    {String(val)}
                  </code>
                ) : (
                  <span>{String(val)}</span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </CardSurface>
  );
}
