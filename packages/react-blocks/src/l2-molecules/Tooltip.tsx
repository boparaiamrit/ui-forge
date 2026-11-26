import * as React from 'react';

export interface TooltipProps {
  content: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactNode;
}

const POS_CLASS = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-1.5',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-1.5',
  left: 'right-full top-1/2 -translate-y-1/2 me-1.5',
  right: 'left-full top-1/2 -translate-y-1/2 ms-1.5',
};

export function Tooltip({ content, side = 'top', children }: TooltipProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open ? (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-md border border-border bg-foreground px-2.5 py-1 text-[11px] font-medium text-background shadow-md ${POS_CLASS[side]}`}
        >
          {content}
        </span>
      ) : null}
    </span>
  );
}
