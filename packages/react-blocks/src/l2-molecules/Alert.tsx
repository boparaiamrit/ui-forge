import * as React from 'react';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export type AlertTone = 'neutral' | 'primary' | 'good' | 'warn' | 'danger';

export interface AlertProps {
  title: string;
  description?: string;
  tone?: AlertTone;
  dismissible?: boolean;
  onDismiss?: () => void;
}

const TONE_STYLE: Record<AlertTone, { box: string; icon: string; iconColor: string }> = {
  neutral: { box: 'border-border bg-surface-muted/45', icon: 'info', iconColor: 'text-muted-foreground' },
  primary: { box: 'border-primary/30 bg-primary/8', icon: 'sparkles', iconColor: 'text-primary' },
  good: { box: 'border-success/35 bg-success/10', icon: 'shield-check', iconColor: 'text-success' },
  warn: { box: 'border-warning/40 bg-warning/10', icon: 'alert-triangle', iconColor: 'text-warning' },
  danger: { box: 'border-destructive/40 bg-destructive/10', icon: 'shield-alert', iconColor: 'text-destructive' },
};

export function Alert({
  title,
  description,
  tone = 'primary',
  dismissible = false,
  onDismiss,
}: AlertProps) {
  const [dismissed, setDismissed] = React.useState(false);
  if (dismissed) return null;
  const st = TONE_STYLE[tone];

  return (
    <div
      data-slot="alert"
      data-tone={tone}
      role={tone === 'danger' || tone === 'warn' ? 'alert' : 'status'}
      className={`hf-animate-in flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${st.box}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span className={`mt-0.5 shrink-0 ${st.iconColor}`}>
          <Icon name={st.icon} size={15} />
        </span>
        <div className="min-w-0 space-y-0.5">
          <div className="font-semibold text-foreground">{title}</div>
          {description ? <p className="text-muted-foreground leading-relaxed">{description}</p> : null}
        </div>
      </div>
      {dismissible ? (
        <Button
          size="sm"
          hierarchy="tertiary"
          ariaLabel="Dismiss alert"
          onClick={() => {
            setDismissed(true);
            onDismiss?.();
          }}
          className="h-6 w-6 shrink-0 p-0"
        >
          <Icon name="x" size={12} />
        </Button>
      ) : null}
    </div>
  );
}
