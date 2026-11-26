export interface MeterSegment {
  label: string;
  value: number;
  tone?: 'primary' | 'good' | 'warn' | 'danger' | 'neutral';
}

export interface MeterProps {
  segments: readonly MeterSegment[];
  showLegend?: boolean;
}

const BG_MAP = {
  primary: 'bg-primary',
  good: 'bg-success',
  warn: 'bg-warning',
  danger: 'bg-destructive',
  neutral: 'bg-muted-foreground/35',
};

export function Meter({ segments, showLegend = true }: MeterProps) {
  const total = Math.max(1, segments.reduce((sum, s) => sum + Math.max(0, s.value), 0));

  return (
    <div data-slot="meter" className="space-y-2.5">
      <div className="flex h-3.5 w-full gap-1 rounded-full bg-surface-muted/70 p-0.5" role="img" aria-label="Segmented meter">
        {segments.map((seg, idx) => {
          const pct = (Math.max(0, seg.value) / total) * 100;
          const cap =
            idx === 0
              ? 'rounded-s-full rounded-e-xs'
              : idx === segments.length - 1
                ? 'rounded-e-full rounded-s-xs'
                : 'rounded-xs';
          return (
            <div
              key={seg.label}
              title={`${seg.label}: ${seg.value}% (${pct.toFixed(0)}%)`}
              className={`h-full transition-all hover:brightness-110 ${cap} ${BG_MAP[seg.tone ?? 'primary']}`}
              style={{ width: `${pct}%` }}
            />
          );
        })}
      </div>
      {showLegend ? (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          {segments.map((seg) => (
            <span key={seg.label} className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-surface-muted/40 px-2.5 py-0.5">
              <span className={`h-2 w-2 rounded-full ${BG_MAP[seg.tone ?? 'primary']}`} />
              <span>{seg.label}</span>
              <span className="font-semibold tabular-nums text-foreground">{seg.value}%</span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
