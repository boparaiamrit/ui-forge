import * as React from 'react';
import { createPortal } from 'react-dom';
import {
  computeFloatingPosition,
  DATE_RANGE_PRESETS,
  formatDateRangeValue,
  formatHumanDateRange,
  parseDateRange,
  parseIsoDate,
  resolveDatePreset,
  todayIsoInTimeZone,
  type DatePresetId,
} from '@ui-forge/contracts';
import { Button } from '../l1-atoms/Button';
import { CalendarGrid } from '../l1-atoms/CalendarGrid';
import { Icon } from '../l1-atoms/Icon';

export interface DateRangePickerProps {
  id?: string;
  label?: string;
  value: string;
  placeholder?: string;
  timeZone?: string;
  locale?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function DateRangePicker({
  id,
  label,
  value,
  placeholder = 'Select date range',
  timeZone = 'UTC',
  locale = 'en',
  disabled = false,
  onChange,
}: DateRangePickerProps) {
  const todayIso = React.useMemo(() => todayIsoInTimeZone(timeZone), [timeZone]);
  const parsed = React.useMemo(() => parseDateRange(value), [value]);
  const anchor = parseIsoDate(parsed.from) ?? parseIsoDate(todayIso) ?? { year: 2026, month: 11, day: 1 };

  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState({ top: 0, left: 0, maxHeight: 420 });
  const [draftFrom, setDraftFrom] = React.useState(parsed.from);
  const [draftTo, setDraftTo] = React.useState(parsed.to);
  const [viewYear, setViewYear] = React.useState(anchor.year);
  const [viewMonth, setViewMonth] = React.useState(anchor.month);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const panelRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => { setDraftFrom(parsed.from); setDraftTo(parsed.to); }, [parsed.from, parsed.to]);

  const reposition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const isNarrow = window.innerWidth < 640;
    const estW = isNarrow ? Math.min(340, window.innerWidth - 16) : 440;
    const estH = isNarrow ? 460 : 336;
    const rtl = document.documentElement.dir === 'rtl' || Boolean(el.closest('[dir="rtl"]'));
    const next = computeFloatingPosition(
      rect,
      { width: estW, height: estH },
      { width: window.innerWidth, height: window.innerHeight },
      { align: 'start', rtl },
    );
    setPos({ top: next.top, left: next.left, maxHeight: next.maxHeight });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    reposition();
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); } };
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

  const handleDayClick = (iso: string) => {
    if (!draftFrom || (draftFrom && draftTo)) { setDraftFrom(iso); setDraftTo(''); return; }
    const nextFrom = iso < draftFrom ? iso : draftFrom;
    const nextTo = iso < draftFrom ? draftFrom : iso;
    setDraftFrom(nextFrom); setDraftTo(nextTo);
    onChange(formatDateRangeValue(nextFrom, nextTo));
    setOpen(false);
  };

  const applyPreset = (presetId: DatePresetId) => {
    const r = resolveDatePreset(presetId, timeZone);
    setDraftFrom(r.from); setDraftTo(r.to);
    const p = parseIsoDate(r.from);
    if (p) { setViewYear(p.year); setViewMonth(p.month); }
    onChange(formatDateRangeValue(r.from, r.to));
    setOpen(false);
  };

  const display = formatHumanDateRange(value, locale);

  const panelEl = open ? (
    <div
      ref={panelRef}
      style={{ top: `${pos.top}px`, left: `${pos.left}px`, maxHeight: `${pos.maxHeight}px` }}
      className="fixed z-[70] flex max-w-[calc(100vw-1rem)] flex-col sm:flex-row gap-3 overflow-y-auto rounded-lg border border-border bg-surface p-3 shadow-xl"
    >
      <div className="flex flex-row sm:flex-col flex-wrap gap-1 border-b sm:border-b-0 sm:border-e border-border pb-2 sm:pb-0 sm:pe-3 sm:min-w-[128px]">
        <div className="w-full px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Presets</div>
        {DATE_RANGE_PRESETS.map((preset) => (
          <button key={preset.id} type="button" onClick={() => applyPreset(preset.id)} className="rounded-md px-2 py-1.5 text-start text-xs text-foreground hover:bg-surface-muted cursor-pointer">
            {preset.label}
          </button>
        ))}
      </div>
      <div className="space-y-2.5">
        <CalendarGrid year={viewYear} month={viewMonth} todayIso={todayIso} rangeFrom={draftFrom} rangeTo={draftTo || draftFrom} locale={locale} onMonthChange={(y, m) => { setViewYear(y); setViewMonth(m); }} onSelectDate={handleDayClick} />
        <div className="flex items-center justify-between border-t border-border pt-2">
          <span className="text-[11px] text-muted-foreground">{draftFrom && !draftTo ? 'Pick end date...' : timeZone}</span>
          <Button size="sm" hierarchy="tertiary" onClick={() => { onChange(''); setOpen(false); }}>Clear</Button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="relative inline-block max-w-full">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-label={label ?? placeholder}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 w-full sm:w-auto sm:min-w-[210px] items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-xs text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          <Icon name="calendar-range" size={14} className="text-muted-foreground shrink-0" />
          {label ? <span className="font-medium text-muted-foreground">{label}:</span> : null}
          <span className={display ? 'font-medium truncate' : 'text-muted-foreground truncate'}>{display || placeholder}</span>
        </span>
        {value ? (
          <span role="button" tabIndex={0} aria-label="Clear date range" onClick={(e) => { e.stopPropagation(); onChange(''); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onChange(''); } }} className="rounded p-0.5 text-muted-foreground hover:bg-surface-muted">
            <Icon name="x" size={12} />
          </span>
        ) : null}
      </button>
      {panelEl && typeof document !== 'undefined' ? createPortal(panelEl, document.body) : null}
    </div>
  );
}
