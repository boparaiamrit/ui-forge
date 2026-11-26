import * as React from 'react';
import { formatHumanIsoDate, parseIsoDate, todayIsoInTimeZone } from '@ui-forge/contracts';
import { Button } from '../l1-atoms/Button';
import { CalendarGrid } from '../l1-atoms/CalendarGrid';
import { Icon } from '../l1-atoms/Icon';

export interface DatePickerProps {
  id?: string;
  value: string;
  placeholder?: string;
  timeZone?: string;
  locale?: string;
  minIso?: string;
  maxIso?: string;
  disabled?: boolean;
  ariaLabel?: string;
  onChange: (iso: string) => void;
}

export function DatePicker({
  id,
  value,
  placeholder = 'Pick a date',
  timeZone = 'UTC',
  locale = 'en',
  minIso,
  maxIso,
  disabled = false,
  ariaLabel,
  onChange,
}: DatePickerProps) {
  const todayIso = React.useMemo(() => todayIsoInTimeZone(timeZone), [timeZone]);
  const anchor = parseIsoDate(value) ?? parseIsoDate(todayIso) ?? { year: 2026, month: 11, day: 1 };
  const [open, setOpen] = React.useState(false);
  const [viewYear, setViewYear] = React.useState(anchor.year);
  const [viewMonth, setViewMonth] = React.useState(anchor.month);
  const wrapRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const p = parseIsoDate(value);
    if (p) { setViewYear(p.year); setViewMonth(p.month); }
  }, [value]);

  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const display = formatHumanIsoDate(value, locale);

  return (
    <div ref={wrapRef} className="relative w-full">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-label={ariaLabel ?? placeholder}
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-sm text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Icon name="calendar" size={14} className="text-muted-foreground" />
          <span className={display ? '' : 'text-muted-foreground'}>{display || placeholder}</span>
        </span>
        {value ? (
          <span role="button" tabIndex={0} aria-label="Clear date" onClick={(e) => { e.stopPropagation(); onChange(''); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onChange(''); } }} className="rounded p-0.5 text-muted-foreground hover:bg-surface-muted">
            <Icon name="x" size={12} />
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute start-0 top-10 z-50 rounded-lg border border-border bg-surface p-3 shadow-xl space-y-2.5">
          <CalendarGrid year={viewYear} month={viewMonth} todayIso={todayIso} selectedIso={value} minIso={minIso} maxIso={maxIso} locale={locale} onMonthChange={(y, m) => { setViewYear(y); setViewMonth(m); }} onSelectDate={(iso) => { onChange(iso); setOpen(false); }} />
          <div className="flex items-center justify-between border-t border-border pt-2">
            <Button size="sm" hierarchy="tertiary" onClick={() => { onChange(todayIso); setOpen(false); }}>Today</Button>
            <span className="text-[10px] text-muted-foreground">{timeZone}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
