import * as React from 'react';
import { createPortal } from 'react-dom';
import { computeFloatingPosition } from '@ui-forge/contracts';
import { Icon } from '../l1-atoms/Icon';

export interface DropdownMenuItem {
  id: string;
  label: string;
  destructive?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export interface DropdownMenuProps {
  items: readonly DropdownMenuItem[];
  triggerLabel?: string;
  ariaLabel?: string;
  align?: 'start' | 'end';
  onSelect: (id: string) => void;
}

export function DropdownMenu({ items, triggerLabel, ariaLabel = 'Open menu', align = 'end', onSelect }: DropdownMenuProps) {
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number; maxHeight: number }>({ top: 0, left: 0, maxHeight: 280 });
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const reposition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const estH = Math.min(320, items.length * 32 + 12);
    const estW = 188;
    const rtl = document.documentElement.dir === 'rtl' || Boolean(el.closest('[dir="rtl"]'));
    const next = computeFloatingPosition(
      rect,
      { width: estW, height: estH },
      { width: window.innerWidth, height: window.innerHeight },
      { align, rtl },
    );
    setPos({ top: next.top, left: next.left, maxHeight: next.maxHeight });
  }, [align, items.length]);

  React.useEffect(() => {
    if (!open) return;
    reposition();
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, reposition]);

  const menuEl = open ? (
    <div
      ref={menuRef}
      role="menu"
      aria-label={ariaLabel}
      style={{ top: `${pos.top}px`, left: `${pos.left}px`, maxHeight: `${pos.maxHeight}px` }}
      className="fixed z-[70] min-w-[180px] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-xl"
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          onClick={() => {
            if (!item.disabled) {
              setOpen(false);
              onSelect(item.id);
              triggerRef.current?.focus();
            }
          }}
          className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
            item.destructive ? 'text-destructive hover:bg-destructive/10' : 'text-foreground hover:bg-surface-muted'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {item.disabled ? <Icon name="lock" size={12} /> : null}
            {item.label}
          </span>
          {item.disabled && item.disabledReason ? <span className="text-[10px] text-muted-foreground">{item.disabledReason}</span> : null}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
      >
        {triggerLabel ? <span>{triggerLabel}</span> : <Icon name="more-horizontal" size={16} />}
      </button>
      {menuEl && typeof document !== 'undefined' ? createPortal(menuEl, document.body) : null}
    </div>
  );
}
