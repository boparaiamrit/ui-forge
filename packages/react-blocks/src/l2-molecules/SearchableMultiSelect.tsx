import * as React from 'react';
import type { OptionItem } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Checkbox } from '../l1-atoms/Checkbox';
import { Icon } from '../l1-atoms/Icon';

export interface SearchableMultiSelectProps {
  id?: string;
  values: readonly string[];
  options: readonly OptionItem[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  onChange: (values: string[]) => void;
}

export function SearchableMultiSelect({
  id,
  values,
  options,
  placeholder = 'Select one or more...',
  searchPlaceholder = 'Search options...',
  disabled = false,
  ariaLabel,
  onChange,
}: SearchableMultiSelectProps) {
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

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const toggle = (val: string) => onChange(values.includes(val) ? values.filter((v) => v !== val) : [...values, val]);
  const selectedItems = options.filter((o) => values.includes(o.value));

  return (
    <div ref={wrapRef} className="relative w-full">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-label={ariaLabel ?? placeholder}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-9 w-full flex-wrap items-center justify-between gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-1">
          {selectedItems.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            selectedItems.slice(0, 3).map((item) => <Badge key={item.value} tone="primary">{item.label}</Badge>)
          )}
          {selectedItems.length > 3 ? <Badge tone="neutral">+{selectedItems.length - 3}</Badge> : null}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {values.length > 0 ? (
            <span role="button" tabIndex={0} aria-label="Clear selection" onClick={(e) => { e.stopPropagation(); onChange([]); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onChange([]); } }} className="rounded p-0.5 text-muted-foreground hover:bg-surface-muted">
              <Icon name="x" size={12} />
            </span>
          ) : null}
          <Icon name="chevrons-up-down" size={14} className="text-muted-foreground" />
        </div>
      </button>

      {open ? (
        <div className="absolute start-0 top-10 z-50 w-72 rounded-lg border border-border bg-surface p-2 shadow-xl space-y-2">
          <div className="relative">
            <Icon name="search" size={13} className="pointer-events-none absolute start-2.5 top-2.5 text-muted-foreground" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={searchPlaceholder} className="h-8 w-full rounded-md border border-border bg-surface ps-8 pe-2 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring" />
          </div>
          <div className="max-h-52 overflow-y-auto space-y-0.5">
            {filtered.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-surface-muted cursor-pointer">
                <Checkbox checked={values.includes(opt.value)} disabled={opt.disabled} onCheckedChange={() => toggle(opt.value)} />
                <span className="flex-1 truncate font-medium text-foreground">{opt.label}</span>
                {opt.badge ? <Badge tone="neutral">{opt.badge}</Badge> : null}
              </label>
            ))}
            {filtered.length === 0 ? <div className="py-3 text-center text-xs text-muted-foreground">No matching options</div> : null}
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2">
            <Button size="sm" hierarchy="tertiary" onClick={() => onChange(options.filter((o) => !o.disabled).map((o) => o.value))}>Select All</Button>
            <Button size="sm" hierarchy="tertiary" onClick={() => onChange([])}>Clear</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
