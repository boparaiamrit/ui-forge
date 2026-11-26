import * as React from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface ModalDialogProps {
  open: boolean;
  title: string;
  description?: string;
  width?: 'sm' | 'md' | 'lg' | 'xl';
  onClose: () => void;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}

const WIDTH_MAP = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

export function ModalDialog({ open, title, description, width = 'md', onClose, children, footer }: ModalDialogProps) {
  const prevFocusRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prevFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const dialog = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-label={title} className={`relative z-10 flex max-h-[90dvh] w-full flex-col rounded-xl border border-border bg-surface shadow-2xl ${WIDTH_MAP[width]}`}>
        <div className="flex items-start justify-between gap-4 border-b border-border px-4 sm:px-5 py-3.5 sm:py-4">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-sm font-semibold text-foreground truncate">{title}</h2>
            {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
          </div>
          <Button size="sm" hierarchy="tertiary" ariaLabel="Close dialog" onClick={onClose}>
            <Icon name="x" size={16} />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3.5 sm:py-4">{children}</div>
        {footer ? <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 sm:px-5 py-3">{footer}</div> : null}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog;
}
