import { Icon } from '../l1-atoms/Icon';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Button } from '../l1-atoms/Button';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <CardSurface className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-muted-foreground">
        <Icon name="inbox" size={20} />
      </div>
      <h4 className="text-sm font-semibold text-foreground">{title}</h4>
      {description ? <p className="max-w-md text-xs text-muted-foreground">{description}</p> : null}
      {actionLabel && onAction ? (
        <div className="mt-2">
          <Button hierarchy="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </CardSurface>
  );
}
