import * as React from 'react';
import { snapGap, snapSpan } from '@ui-forge/contracts';
import { Icon } from '../l1-atoms/Icon';

export interface SectionProps {
  title?: string;
  description?: string;
  bordered?: boolean;
  collapsible?: boolean;
  defaultOpen?: boolean;
  gap?: number;
  span?: number | 'full';
  className?: string;
  children?: React.ReactNode;
}

export function Section({
  title,
  description,
  bordered = false,
  collapsible = false,
  defaultOpen = true,
  gap = 4,
  span,
  className = '',
  children,
}: SectionProps) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <section
      data-slot="section"
      data-span={snapSpan(span)}
      className={`min-w-0 ${bordered ? 'rounded-xl border border-border bg-surface/60 p-4' : ''} ${className}`}
    >
      {title || description ? (
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            {title ? <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2> : null}
            {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {collapsible ? (
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? `Collapse ${title ?? 'section'}` : `Expand ${title ?? 'section'}`}
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted cursor-pointer"
            >
              <Icon name="chevron-down" size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          ) : null}
        </div>
      ) : null}
      {!collapsible || open ? (
        <div data-slot="stack" data-gap={snapGap(gap)}>
          {children}
        </div>
      ) : null}
    </section>
  );
}
