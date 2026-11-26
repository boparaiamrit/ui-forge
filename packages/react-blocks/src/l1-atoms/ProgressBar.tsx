export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  tone?: 'primary' | 'good' | 'warn' | 'danger';
  showValue?: boolean;
}

const FILL_CLASSES = {
  primary: 'bg-primary',
  good: 'bg-success',
  warn: 'bg-warning',
  danger: 'bg-destructive',
};

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = 'primary',
  showValue = false,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div className="space-y-1">
      {label || showValue ? (
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">{label}</span>
          {showValue ? <span className="font-medium tabular-nums text-foreground">{pct}%</span> : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label ?? 'Progress'}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
      >
        <div
          className={`h-full rounded-full transition-all duration-200 ${FILL_CLASSES[tone]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
