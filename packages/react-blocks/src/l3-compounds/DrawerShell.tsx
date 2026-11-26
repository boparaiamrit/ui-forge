import * as React from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface DrawerShellProps {
  open: boolean;
  title: string;
  description?: string;
  width?: 'md' | 'lg' | 'xl';
  onClose: () => void;
  children?: React.ReactNode;
}

const WIDTH_CLASS = {
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function DrawerShell({
  open,
  title,
  description,
  width = 'lg',
  onClose,
  children,
}: DrawerShellProps) {
  const prevFocusRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const drawer = (
    <div className="fixed inset-0 z-50">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`fixed inset-y-0 end-0 z-50 flex h-dvh w-full flex-col border-s border-border bg-background shadow-2xl ${WIDTH_CLASS[width]}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="space-y-1 min-w-0">
            <h2 className="text-base font-semibold text-foreground truncate">{title}</h2>
            {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
          </div>
          <Button size="sm" hierarchy="tertiary" ariaLabel="Close drawer" onClick={onClose}>
            <Icon name="x" size={16} />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(drawer, document.body) : drawer;
}
