import { Badge, type BadgeTone } from '../l1-atoms/Badge';

export interface TimelineEventSpec {
  id: string;
  title: string;
  timestamp: string;
  description?: string;
  tone?: BadgeTone;
  actor?: string;
}

export interface TimelineProps {
  events: readonly TimelineEventSpec[];
}

const DOT_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-muted-foreground',
  primary: 'bg-primary',
  good: 'bg-success',
  warn: 'bg-warning',
  danger: 'bg-destructive',
};

export function Timeline({ events }: TimelineProps) {
  return (
    <ol data-slot="timeline" className="relative space-y-4 border-s border-border ps-4">
      {events.map((ev) => (
        <li key={ev.id} className="relative">
          <span
            className={`absolute -start-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-surface ${DOT_MAP[ev.tone ?? 'primary']}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">{ev.title}</span>
            <div className="flex items-center gap-1.5">
              {ev.actor ? <Badge tone="neutral">{ev.actor}</Badge> : null}
              <span className="text-[11px] tabular-nums text-muted-foreground">{ev.timestamp}</span>
            </div>
          </div>
          {ev.description ? <p className="mt-0.5 text-xs text-muted-foreground">{ev.description}</p> : null}
        </li>
      ))}
    </ol>
  );
}
