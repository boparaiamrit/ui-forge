import * as React from 'react';
import { createPortal } from 'react-dom';
import { computeFloatingPosition } from '@ui-forge/contracts';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface PopoverProps {
  triggerLabel: string;
  title?: string;
  align?: 'start' | 'end';
  ariaLabel?: string;
  children: React.ReactNode;
}

export function Popover({
  triggerLabel,
  title,
  align = 'start',
  ariaLabel,
  children,
}: PopoverProps) {
  const [open, setOpen] = React.useState(false);
  const [coords, setCoords] = React.useState<{ top: number; left: number; maxHeight: number }>({
    top: 0,
    left: 0,
    maxHeight: 360,
  });
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  const reposition = React.useCallback(() => {
    const tr = triggerRef.current?.getBoundingClientRect();
    if (!tr) return;
    const w = panelRef.current?.offsetWidth ?? 288;
    const h = panelRef.current?.offsetHeight ?? 200;
    const pos = computeFloatingPosition(
      { top: tr.top, left: tr.left, right: tr.right, bottom: tr.bottom, width: tr.width, height: tr.height },
      { width: w, height: h },
      { width: window.innerWidth, height: window.innerHeight },
      { align, gap: 6, rtl: document.documentElement.dir === 'rtl' },
    );
    setCoords({ top: pos.top, left: pos.left, maxHeight: pos.maxHeight });
  }, [align]);

  React.useLayoutEffect(() => {
    if (!open) return;
    reposition();
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('keydown', onEsc);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, reposition]);

  return (
    <span data-slot="popover" className="inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ariaLabel ?? triggerLabel}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-surface-muted cursor-pointer"
      >
        <Icon name="info" size={13} className="text-primary" />
        <span>{triggerLabel}</span>
      </button>
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label={title ?? triggerLabel}
              data-slot="popover-content"
              style={{ position: 'fixed', top: coords.top, left: coords.left, maxHeight: coords.maxHeight }}
              className="hf-animate-scale-in z-50 w-72 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-border bg-surface p-3.5 text-xs shadow-lg"
            >
              {title ? (
                <div className="mb-2 flex items-center justify-between gap-2 border-b border-border pb-2">
                  <span className="font-semibold text-foreground">{title}</span>
                  <Button size="sm" hierarchy="tertiary" ariaLabel="Close popover" onClick={() => setOpen(false)} className="h-6 w-6 p-0">
                    <Icon name="x" size={12} />
                  </Button>
                </div>
              ) : null}
              <div className="space-y-2">{children}</div>
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
