import * as React from 'react';
import {
  buildMonthGrid,
  formatMonthHeading,
  ICON_PATHS,
  shiftMonth,
  WEEKDAY_LABELS_MON,
} from '@ui-forge/contracts';

export interface CalendarGridProps {
  year: number;
  month: number; // 1..12
  todayIso?: string;
  selectedIso?: string;
  rangeFrom?: string;
  rangeTo?: string;
  minIso?: string;
  maxIso?: string;
  locale?: string;
  onSelectDate: (iso: string) => void;
  onMonthChange: (year: number, month: number) => void;
}

export function CalendarGrid({
  year,
  month,
  todayIso,
  selectedIso,
  rangeFrom,
  rangeTo,
  minIso,
  maxIso,
  locale = 'en',
  onSelectDate,
  onMonthChange,
}: CalendarGridProps) {
  const cells = React.useMemo(
    () => buildMonthGrid(year, month, { todayIso, selectedIso, rangeFrom, rangeTo, minIso, maxIso }),
    [year, month, todayIso, selectedIso, rangeFrom, rangeTo, minIso, maxIso],
  );

  const prev = () => {
    const next = shiftMonth(year, month, -1);
    onMonthChange(next.year, next.month);
  };
  const next = () => {
    const nextM = shiftMonth(year, month, 1);
    onMonthChange(nextM.year, nextM.month);
  };

  return (
    <div className="w-64 select-none">
      <div className="mb-2 flex items-center justify-between px-1">
        <button
          type="button"
          aria-label="Previous month"
          onClick={prev}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted hover:text-foreground cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="rtl:rotate-180" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON_PATHS['chevron-left'] }} />
        </button>
        <span className="text-xs font-semibold text-foreground">
          {formatMonthHeading(year, month, locale)}
        </span>
        <button
          type="button"
          aria-label="Next month"
          onClick={next}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted hover:text-foreground cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="rtl:rotate-180" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON_PATHS['chevron-right'] }} />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-medium text-muted-foreground">
        {WEEKDAY_LABELS_MON.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      <div role="grid" aria-label="Calendar days" className="grid grid-cols-7 gap-0.5">
        {cells.map((cell) => {
          const isEdge = cell.isSelected || cell.isRangeStart || cell.isRangeEnd;
          return (
            <button
              key={cell.iso}
              type="button"
              data-date={cell.iso}
              disabled={cell.isDisabled}
              aria-pressed={isEdge}
              onClick={() => onSelectDate(cell.iso)}
              className={`h-8 rounded-md text-xs tabular-nums transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 ${
                isEdge
                  ? 'bg-primary font-semibold text-primary-foreground'
                  : cell.isInRange
                    ? 'bg-primary/15 text-primary'
                    : cell.inCurrentMonth
                      ? 'text-foreground hover:bg-surface-muted'
                      : 'text-muted-foreground/50 hover:bg-surface-muted/60'
              } ${cell.isToday && !isEdge ? 'ring-1 ring-primary' : ''}`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
