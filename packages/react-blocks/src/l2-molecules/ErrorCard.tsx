import { Icon } from '../l1-atoms/Icon';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Button } from '../l1-atoms/Button';
import { Badge } from '../l1-atoms/Badge';

export interface ErrorCardProps {
  title: string;
  message: string;
  widgetId?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorCard({
  title,
  message,
  widgetId,
  retryLabel = 'Retry Widget',
  onRetry,
}: ErrorCardProps) {
  return (
    <CardSurface className="border-destructive/40 bg-destructive/5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-destructive/15 text-destructive">
            <Icon name="alert-triangle" size={16} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-foreground">{title}</h4>
              {widgetId ? <Badge tone="danger">Isolated: {widgetId}</Badge> : null}
            </div>
            <p className="text-xs text-muted-foreground">{message}</p>
            <p className="text-[11px] text-muted-foreground">
              Sibling widgets and navigation remain unaffected by this widget failure.
            </p>
          </div>
        </div>
        {onRetry ? (
          <Button hierarchy="secondary" size="sm" onClick={onRetry}>
            <Icon name="rotate-ccw" size={14} />
            {retryLabel}
          </Button>
        ) : null}
      </div>
    </CardSurface>
  );
}
