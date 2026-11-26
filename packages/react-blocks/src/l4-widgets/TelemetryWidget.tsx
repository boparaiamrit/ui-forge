import { useQuery } from '@tanstack/react-query';
import { buildQueryKey, executeQuery, type WidgetSpec } from '@ui-forge/contracts';
import { Badge, type BadgeTone } from '../l1-atoms/Badge';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Flag } from '../l1-atoms/Flag';
import { Meter, type MeterSegment } from '../l1-atoms/Meter';
import { Skeleton } from '../l1-atoms/Skeleton';
import { Sparkline } from '../l1-atoms/Sparkline';
import { CalendarHeatmap } from '../l2-molecules/CalendarHeatmap';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { Gauge } from '../l2-molecules/Gauge';
import { Timeline, type TimelineEventSpec } from '../l2-molecules/Timeline';

export type TelemetrySpec = Extract<WidgetSpec, { type: 'telemetry' }>;

export interface TelemetryWidgetProps {
  spec: TelemetrySpec;
  workspaceId: string;
}

interface TelemetryPayload {
  resilienceScore: number;
  sparklines: { label: string; value: string; delta: string; tone: 'primary' | 'good' | 'warn' | 'danger'; series: number[] }[];
  meterSegments: MeterSegment[];
  regions: { code: string; label: string; users: number; score: number }[];
  heatmap: { date: string; count: number }[];
  timeline: TimelineEventSpec[];
}

export function TelemetryWidget({ spec, workspaceId }: TelemetryWidgetProps) {
  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId),
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<TelemetryPayload>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        signal,
      }),
  });

  if (query.isPending) return <Skeleton variant="telemetry" />;
  if (query.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Telemetry failed'}
        message={query.error.message}
        widgetId={spec.id}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const data = query.data;

  return (
    <div data-telemetry-widget="true" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <CardSurface elevated className="flex flex-col items-center justify-center lg:col-span-4">
          <Gauge
            value={data.resilienceScore}
            label="Human Resilience Index"
            unit="/ 100"
            tone={data.resilienceScore >= 80 ? 'good' : 'primary'}
          />
        </CardSurface>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
          {data.sparklines.map((sp) => (
            <CardSurface key={sp.label} elevated className="flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{sp.label}</span>
                <Badge tone={sp.tone as BadgeTone}>{sp.delta}</Badge>
              </div>
              <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">{sp.value}</div>
              <Sparkline values={sp.series} width={220} height={48} tone={sp.tone} label={sp.label} className="h-12 w-full" />
            </CardSurface>
          ))}
        </div>
      </div>

      <CardSurface elevated className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Simulation Outcome Distribution
        </h3>
        <Meter segments={data.meterSegments} />
      </CardSurface>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <CardSurface elevated className="space-y-3 lg:col-span-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Regional Readiness (Inline SVG Flags)
          </h3>
          <div className="divide-y divide-border">
            {data.regions.map((r) => (
              <div key={r.code} className="flex items-center justify-between gap-2 py-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Flag code={r.code} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">{r.label}</div>
                    <div className="text-[11px] text-muted-foreground">{r.users.toLocaleString()} recipients</div>
                  </div>
                </div>
                <Badge tone={r.score >= 80 ? 'good' : 'warn'}>{r.score}/100</Badge>
              </div>
            ))}
          </div>
        </CardSurface>

        <CardSurface elevated className="space-y-4 lg:col-span-7">
          <CalendarHeatmap cells={data.heatmap} title="28-Day Simulation & ESA Activity" />
          <div className="border-t border-border pt-3">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Live Telemetry Feed
            </h4>
            <Timeline events={data.timeline} />
          </div>
        </CardSurface>
      </div>
    </div>
  );
}
