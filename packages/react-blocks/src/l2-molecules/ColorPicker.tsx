import * as React from 'react';
import { contrastRatio, parseHexColor, pickReadableForeground } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Input } from '../l1-atoms/Input';

export interface ColorPickerProps {
  id?: string;
  value: string;
  swatches?: readonly string[];
  disabled?: boolean;
  onChange: (hex: string) => void;
}

const DEFAULT_SWATCHES = ['#1d4ed8', '#0b7a3e', '#0f766e', '#6d28d9', '#be123c', '#b45309', '#1e293b', '#0284c7'];

export function ColorPicker({ id, value, swatches = DEFAULT_SWATCHES, disabled = false, onChange }: ColorPickerProps) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(value || '#1d4ed8');
  const wrapRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => { if (value) setDraft(value); }, [value]);
  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const validHex = parseHexColor(value) ?? '#1d4ed8';
  const ratio = contrastRatio(validHex, pickReadableForeground(validHex));

  return (
    <div ref={wrapRef} className="relative w-full">
      <button id={id} type="button" disabled={disabled} aria-expanded={open} aria-label="Pick brand color" onClick={() => setOpen((v) => !v)} className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-sm text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer">
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded-sm border border-border shrink-0" style={{ backgroundColor: validHex }} />
          <span className="font-mono text-xs">{validHex}</span>
        </span>
        <Badge tone={ratio >= 4.5 ? 'good' : 'warn'}>{ratio}:1 AA</Badge>
      </button>

      {open ? (
        <div className="absolute start-0 top-10 z-50 w-64 rounded-lg border border-border bg-surface p-3 shadow-xl space-y-3">
          <div className="grid grid-cols-4 gap-2">
            {swatches.map((hex) => (
              <button key={hex} type="button" aria-label={`Color ${hex}`} onClick={() => { onChange(hex); setDraft(hex); setOpen(false); }} className={`h-7 rounded-md border cursor-pointer ${validHex === hex.toLowerCase() ? 'ring-2 ring-ring border-foreground' : 'border-border'}`} style={{ backgroundColor: hex }} />
            ))}
          </div>
          <div className="space-y-1">
            <Input value={draft} placeholder="#1d4ed8" dir="ltr" invalid={Boolean(draft) && !parseHexColor(draft)} onChange={(next) => { setDraft(next); const p = parseHexColor(next); if (p) onChange(p); }} />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>WCAG text contrast</span>
              <span className="font-mono font-medium text-foreground">{ratio}:1</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
