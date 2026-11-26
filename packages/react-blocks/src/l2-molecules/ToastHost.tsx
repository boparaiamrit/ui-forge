import * as React from 'react';
import { subscribeToasts, type ToastMessage } from '@ui-forge/contracts';
import { Icon } from '../l1-atoms/Icon';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';

export function ToastHost() {
  const [items, setItems] = React.useState<ToastMessage[]>([]);

  React.useEffect(() => {
    return subscribeToasts((msg) => {
      setItems((prev) => [...prev.slice(-3), msg]);
      setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.id !== msg.id));
      }, 4500);
    });
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 end-4 z-50 flex w-80 flex-col gap-2"
    >
      {items.map((item) => (
        <CardSurface key={item.id} elevated className="flex items-start justify-between gap-2 p-3 shadow-lg">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <Badge tone={item.tone === 'info' ? 'primary' : item.tone}>{item.tone}</Badge>
              <span className="truncate text-xs font-semibold text-foreground">{item.title}</span>
            </div>
            {item.description ? (
              <p className="text-[11px] text-muted-foreground">{item.description}</p>
            ) : null}
          </div>
          <Button
            size="sm"
            hierarchy="tertiary"
            ariaLabel="Dismiss notification"
            onClick={() => setItems((prev) => prev.filter((t) => t.id !== item.id))}
            className="h-6 w-6 px-0"
          >
            <Icon name="x" size={12} />
          </Button>
        </CardSurface>
      ))}
    </div>
  );
}
