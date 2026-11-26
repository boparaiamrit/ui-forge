import * as React from 'react';
import { quantizeHeatmapCells } from '@ui-forge/contracts';

export interface CalendarHeatmapProps {
  cells: readonly { date: string; count: number }[];
  title?: string;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LEVEL_CLASS = [
  'bg-surface-muted/80',
  'bg-primary/20',
  'bg-primary/45',
  'bg-primary/72',
  'bg-primary',
];

export function CalendarHeatmap({ cells, title = '28-Day Simulation Activity' }: CalendarHeatmapProps) {
  const quantized = React.useMemo(() => quantizeHeatmapCells(cells), [cells]);
  const [hovered, setHovered] = React.useState<{ date: string; count: number } | null>(null);

  return (
    <div data-slot="calendar-heatmap" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-foreground">{title}</span>
        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
          {hovered ? `${hovered.date} · ${hovered.count} events` : `${cells.length} days`}
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-medium text-muted-foreground">
        {DAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5" role="grid" aria-label={title}>
        {quantized.map((cell) => (
          <button
            key={cell.date}
            type="button"
            title={`${cell.date}: ${cell.count} events`}
            aria-label={`${cell.date}: ${cell.count} events`}
            onMouseEnter={() => setHovered(cell)}
            onFocus={() => setHovered(cell)}
            className={`h-7 rounded-md border border-border/50 transition-all hover:scale-[1.04] hover:ring-2 hover:ring-primary/45 cursor-pointer ${LEVEL_CLASS[cell.level]}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
        <span>Less</span>
        {LEVEL_CLASS.map((cls, idx) => (
          <span key={idx} className={`h-2.5 w-2.5 rounded-[3px] border border-border/50 ${cls}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
