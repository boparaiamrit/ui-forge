import * as React from 'react';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';

export interface TypedConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  typedMatch?: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function TypedConfirmDialog({
  open,
  title,
  description,
  typedMatch,
  confirmLabel = 'Confirm Delete',
  loading = false,
  onConfirm,
  onCancel,
}: TypedConfirmDialogProps) {
  const [typed, setTyped] = React.useState('');
  React.useEffect(() => { if (!open) setTyped(''); }, [open]);
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  const canConfirm = !typedMatch || typed.trim() === typedMatch.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onCancel} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-label={title} className="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-destructive/15 p-2 text-destructive"><Icon name="alert-triangle" size={18} /></div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">{title}</h2>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        </div>
        {typedMatch ? (
          <div className="space-y-1.5">
            <label htmlFor="typed-confirm-input" className="text-xs text-muted-foreground">
              Type <strong className="font-mono text-foreground">{typedMatch}</strong> to confirm:
            </label>
            <Input id="typed-confirm-input" value={typed} placeholder={typedMatch} onChange={setTyped} />
          </div>
        ) : null}
        <div className="flex justify-end gap-2 pt-1">
          <Button hierarchy="tertiary" onClick={onCancel}>Cancel</Button>
          <Button hierarchy="destructive" disabled={!canConfirm} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
