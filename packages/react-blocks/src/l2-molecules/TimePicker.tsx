import * as React from 'react';
import { normalizeTime24, parseTime24 } from '@ui-forge/contracts';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';

export interface TimePickerProps {
  id?: string;
  value: string;
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

const QUICK_SLOTS = ['08:00', '09:00', '09:30', '10:00', '12:00', '14:00', '16:00', '18:00'];

export function TimePicker({ id, value, placeholder = 'HH:MM', disabled = false, onChange }: TimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const wrapRef = React.useRef<HTMLDivElement | null>(null);
  const parsed = parseTime24(value) ?? { hours: 9, minutes: 0 };

  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative w-full">
      <button id={id} type="button" disabled={disabled} aria-expanded={open} aria-label="Pick time" onClick={() => setOpen((v) => !v)} className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-sm tabular-nums text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer">
        <span className="inline-flex items-center gap-2">
          <Icon name="clock" size={14} className="text-muted-foreground" />
          <span className={value ? '' : 'text-muted-foreground'}>{value || placeholder}</span>
        </span>
      </button>
      {open ? (
        <div className="absolute start-0 top-10 z-50 w-60 rounded-lg border border-border bg-surface p-3 shadow-xl space-y-3">
          <div className="flex items-center gap-2">
            <Input value={String(parsed.hours).padStart(2, '0')} ariaLabel="Hours" dir="ltr" onChange={(v) => { const h = Number(v.replace(/\D/g, '')); if (Number.isFinite(h)) onChange(normalizeTime24(h, parsed.minutes)); }} />
            <span className="font-bold text-muted-foreground">:</span>
            <Input value={String(parsed.minutes).padStart(2, '0')} ariaLabel="Minutes" dir="ltr" onChange={(v) => { const m = Number(v.replace(/\D/g, '')); if (Number.isFinite(m)) onChange(normalizeTime24(parsed.hours, m)); }} />
          </div>
          <div className="grid grid-cols-4 gap-1">
            {QUICK_SLOTS.map((slot) => (
              <button key={slot} type="button" onClick={() => { onChange(slot); setOpen(false); }} className={`rounded px-1.5 py-1 text-xs tabular-nums cursor-pointer ${value === slot ? 'bg-primary text-primary-foreground font-medium' : 'hover:bg-surface-muted text-foreground'}`}>{slot}</button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
