import { CardSurface } from '../l1-atoms/CardSurface';
import { Badge, type BadgeTone } from '../l1-atoms/Badge';

export interface StatTileProps {
  label: string;
  value: string;
  delta?: string;
  tone?: BadgeTone;
}

export function StatTile({ label, value, delta, tone = 'neutral' }: StatTileProps) {
  return (
    <CardSurface elevated className="flex flex-col justify-between gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-foreground">{value}</span>
        {delta ? <Badge tone={tone}>{delta}</Badge> : null}
      </div>
    </CardSurface>
  );
}
