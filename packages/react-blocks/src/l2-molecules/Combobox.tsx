import * as React from 'react';
import type { OptionItem } from '@ui-forge/contracts';
import { Icon } from '../l1-atoms/Icon';

export interface ComboboxProps {
  id?: string;
  value: string;
  options: readonly OptionItem[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  clearable?: boolean;
  ariaLabel?: string;
  onChange: (value: string) => void;
}

export function Combobox({
  id,
  value,
  options,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No matching options',
  disabled = false,
  clearable = true,
  ariaLabel,
  onChange,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const wrapRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const selected = options.find((o) => o.value === value);
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <div ref={wrapRef} className="relative w-full">
      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-label={ariaLabel ?? placeholder}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-sm text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer"
      >
        <span className={`truncate ${selected ? '' : 'text-muted-foreground'}`}>{selected ? selected.label : placeholder}</span>
        <span className="inline-flex items-center gap-1 shrink-0">
          {clearable && value ? (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear selection"
              onClick={(e) => { e.stopPropagation(); onChange(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onChange(''); } }}
              className="rounded p-0.5 text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            >
              <Icon name="x" size={12} />
            </span>
          ) : null}
          <Icon name="chevrons-up-down" size={14} className="text-muted-foreground" />
        </span>
      </button>

      {open ? (
        <div role="listbox" aria-label={ariaLabel ?? 'Options'} className="absolute start-0 top-10 z-50 min-w-[220px] w-full rounded-lg border border-border bg-surface p-2 shadow-xl space-y-1.5">
          <div className="relative">
            <Icon name="search" size={13} className="pointer-events-none absolute start-2.5 top-2.5 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-md border border-border bg-surface ps-8 pe-2 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {filtered.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  disabled={opt.disabled}
                  onClick={() => { onChange(opt.value); setOpen(false); setQuery(''); }}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs cursor-pointer disabled:opacity-45 ${
                    active ? 'bg-primary/10 font-semibold text-primary' : 'text-foreground hover:bg-surface-muted'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active ? <Icon name="check" size={13} /> : null}
                </button>
              );
            })}
            {filtered.length === 0 ? <div className="py-3 text-center text-xs text-muted-foreground">{emptyMessage}</div> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
