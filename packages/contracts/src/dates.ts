/**
 * L0 — Wall-Clock Calendar, Date Range Presets, Time & Localized Digit Engine (Navree-Aligned)
 *
 * A calendar day is strictly YYYY-MM-DD (never passed through local browser TZ shifts).
 * Workspace timezone is used ONLY to compute "today" on the workspace wall clock.
 */

export interface CalendarDayCell {
  iso: string;
  year: number;
  month: number; // 1..12
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean;
  isDisabled: boolean;
}

export interface DateRangeValue {
  from: string;
  to: string;
}

export type DatePresetId =
  | 'today'
  | 'yesterday'
  | 'last-7-days'
  | 'last-30-days'
  | 'this-month'
  | 'last-month'
  | 'this-quarter';

export interface DatePresetSpec {
  id: DatePresetId;
  label: string;
}

export const DATE_RANGE_PRESETS: readonly DatePresetSpec[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last-7-days', label: 'Last 7 Days' },
  { id: 'last-30-days', label: 'Last 30 Days' },
  { id: 'this-month', label: 'This Month' },
  { id: 'last-month', label: 'Last Month' },
  { id: 'this-quarter', label: 'This Quarter' },
];

export const WEEKDAY_LABELS_MON: readonly string[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const p = parseIsoDate(iso);
  if (!p) return iso;
  const dt = new Date(Date.UTC(p.year, p.month - 1, p.day + deltaDays));
  return formatIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function shiftMonth(year: number, month: number, deltaMonths: number): { year: number; month: number } {
  const dt = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
}

export function todayIsoInTimeZone(timeZone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '01';
    const d = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${y}-${m}-${d}`;
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function resolveDatePreset(
  presetId: DatePresetId,
  timeZone = 'UTC',
  now: Date = new Date(),
): DateRangeValue {
  const today = todayIsoInTimeZone(timeZone, now);
  const p = parseIsoDate(today) ?? { year: 2026, month: 1, day: 1 };

  switch (presetId) {
    case 'today':
      return { from: today, to: today };
    case 'yesterday': {
      const y = addDaysIso(today, -1);
      return { from: y, to: y };
    }
    case 'last-7-days':
      return { from: addDaysIso(today, -6), to: today };
    case 'last-30-days':
      return { from: addDaysIso(today, -29), to: today };
    case 'this-month':
      return {
        from: formatIsoDate(p.year, p.month, 1),
        to: formatIsoDate(p.year, p.month, daysInMonth(p.year, p.month)),
      };
    case 'last-month': {
      const prev = shiftMonth(p.year, p.month, -1);
      return {
        from: formatIsoDate(prev.year, prev.month, 1),
        to: formatIsoDate(prev.year, prev.month, daysInMonth(prev.year, prev.month)),
      };
    }
    case 'this-quarter': {
      const qStartMonth = Math.floor((p.month - 1) / 3) * 3 + 1;
      const qEndMonth = qStartMonth + 2;
      return {
        from: formatIsoDate(p.year, qStartMonth, 1),
        to: formatIsoDate(p.year, qEndMonth, daysInMonth(p.year, qEndMonth)),
      };
    }
  }
}

export function parseDateRange(raw: string): DateRangeValue {
  if (!raw || !raw.includes('..')) {
    const single = parseIsoDate(raw) ? raw.trim() : '';
    return { from: single, to: single };
  }
  const [rawFrom, rawTo] = raw.split('..');
  const from = parseIsoDate(rawFrom ?? '') ? (rawFrom ?? '').trim() : '';
  const to = parseIsoDate(rawTo ?? '') ? (rawTo ?? '').trim() : '';
  return { from, to };
}

export function formatDateRangeValue(from: string, to: string): string {
  if (!from && !to) return '';
  if (from && to && from > to) return `${to}..${from}`;
  return `${from}..${to}`;
}

export function formatMonthHeading(year: number, month: number, locale = 'en'): string {
  try {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
      new Date(Date.UTC(year, month - 1, 1)),
    );
  } catch {
    return `${year}-${pad2(month)}`;
  }
}

export function formatHumanIsoDate(iso: string, locale = 'en'): string {
  const p = parseIsoDate(iso);
  if (!p) return '';
  try {
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(p.year, p.month - 1, p.day)));
  } catch {
    return iso;
  }
}

export function formatHumanDateRange(raw: string, locale = 'en'): string {
  const { from, to } = parseDateRange(raw);
  if (!from && !to) return '';
  if (from && to && from === to) return formatHumanIsoDate(from, locale);
  if (from && to) return `${formatHumanIsoDate(from, locale)} – ${formatHumanIsoDate(to, locale)}`;
  return from ? `From ${formatHumanIsoDate(from, locale)}` : `Until ${formatHumanIsoDate(to, locale)}`;
}

/** Builds a 42-cell (6-week, Monday-first) month grid with range & min/max state. */
export function buildMonthGrid(
  year: number,
  month: number,
  opts: {
    todayIso?: string;
    selectedIso?: string;
    rangeFrom?: string;
    rangeTo?: string;
    minIso?: string;
    maxIso?: string;
  } = {},
): CalendarDayCell[] {
  const firstDowUtc = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0=Sun..6=Sat
  const offsetMon = (firstDowUtc + 6) % 7; // 0=Mon..6=Sun
  const startIso = addDaysIso(formatIsoDate(year, month, 1), -offsetMon);

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const iso = addDaysIso(startIso, i);
    const p = parseIsoDate(iso)!;
    const isRangeStart = Boolean(opts.rangeFrom && iso === opts.rangeFrom);
    const isRangeEnd = Boolean(opts.rangeTo && iso === opts.rangeTo);
    const isInRange = Boolean(opts.rangeFrom && opts.rangeTo && iso >= opts.rangeFrom && iso <= opts.rangeTo);
    const isDisabled = Boolean((opts.minIso && iso < opts.minIso) || (opts.maxIso && iso > opts.maxIso));
    cells.push({
      iso,
      year: p.year,
      month: p.month,
      day: p.day,
      inCurrentMonth: p.year === year && p.month === month,
      isToday: Boolean(opts.todayIso && iso === opts.todayIso),
      isSelected: Boolean(opts.selectedIso && iso === opts.selectedIso) || isRangeStart || isRangeEnd,
      isRangeStart,
      isRangeEnd,
      isInRange,
      isDisabled,
    });
  }
  return cells;
}

/** Normalizes Arabic-Indic (٠-٩), Persian (۰-۹), and Devanagari (०-९) numerals to ASCII 0-9. */
export function foldLocalizedDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06F0))
    .replace(/[\u0966-\u096F]/g, (ch) => String(ch.charCodeAt(0) - 0x0966));
}

export function normalizeTime24(hours: number, minutes: number): string {
  const h = Math.max(0, Math.min(23, Math.floor(hours)));
  const m = Math.max(0, Math.min(59, Math.floor(minutes)));
  return `${pad2(h)}:${pad2(m)}`;
}

export function parseTime24(raw: string): { hours: number; minutes: number } | null {
  const folded = foldLocalizedDigits(raw).trim();
  const m = /^(\d{1,2}):(\d{2})$/.exec(folded);
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return { hours, minutes };
}
