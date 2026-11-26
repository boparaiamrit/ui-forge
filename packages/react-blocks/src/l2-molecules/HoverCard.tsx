import * as React from 'react';
import { createPortal } from 'react-dom';
import { computeFloatingPosition } from '@ui-forge/contracts';
import { CardSurface } from '../l1-atoms/CardSurface';

export interface HoverCardProps {
  triggerLabel: string;
  title?: string;
  subtitle?: string;
  align?: 'start' | 'end';
  children: React.ReactNode;
}

export function HoverCard({
  triggerLabel,
  title,
  subtitle,
  align = 'start',
  children,
}: HoverCardProps) {
  const [open, setOpen] = React.useState(false);
  const [coords, setCoords] = React.useState({ top: 0, left: 0 });
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const schedule = (next: boolean, delayMs: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (next && triggerRef.current) {
        const r = triggerRef.current.getBoundingClientRect();
        const pos = computeFloatingPosition(
          { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
          { width: 288, height: 180 },
          { width: window.innerWidth, height: window.innerHeight },
          { align, gap: 6, rtl: document.documentElement.dir === 'rtl' },
        );
        setCoords({ top: pos.top, left: pos.left });
      }
      setOpen(next);
    }, delayMs);
  };

  React.useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return (
    <span data-slot="hover-card" className="inline-flex">
      <button
        ref={triggerRef}
        type="button"
        onMouseEnter={() => schedule(true, 90)}
        onMouseLeave={() => schedule(false, 150)}
        onFocus={() => schedule(true, 0)}
        onBlur={() => schedule(false, 120)}
        onClick={() => schedule(!open, 0)}
        className="inline-flex items-center gap-1 rounded-md border border-dashed border-primary/45 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 cursor-pointer"
      >
        {triggerLabel}
      </button>
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="tooltip"
              data-slot="hover-card-content"
              style={{ position: 'fixed', top: coords.top, left: coords.left }}
              onMouseEnter={() => schedule(true, 0)}
              onMouseLeave={() => schedule(false, 140)}
              className="hf-animate-scale-in z-50 w-72 max-w-[calc(100vw-1rem)]"
            >
              <CardSurface elevated className="space-y-2 text-xs shadow-xl">
                {title ? (
                  <div>
                    <div className="font-semibold text-foreground">{title}</div>
                    {subtitle ? <div className="text-[11px] text-muted-foreground">{subtitle}</div> : null}
                  </div>
                ) : null}
                {children}
              </CardSurface>
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
