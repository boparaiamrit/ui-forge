import * as React from 'react';
import type { RemoteOption, RemotePageResult } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface RemoteComboboxProps {
  id?: string;
  value: string;
  fetchPage: (args: { query: string; page: number; pageSize: number; signal: AbortSignal }) => Promise<RemotePageResult>;
  resolveOption?: (value: string, signal: AbortSignal) => Promise<RemoteOption | null>;
  placeholder?: string;
  searchPlaceholder?: string;
  footerActionLabel?: string;
  pageSize?: number;
  debounceMs?: number;
  clearable?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  onChange: (value: string) => void;
  onFooterAction?: () => void;
}

export function RemoteCombobox({
  id,
  value,
  fetchPage,
  resolveOption,
  placeholder = 'Search remote list...',
  searchPlaceholder = 'Type to search server...',
  footerActionLabel,
  pageSize = 6,
  debounceMs = 150,
  clearable = true,
  disabled = false,
  ariaLabel,
  onChange,
  onFooterAction,
}: RemoteComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [options, setOptions] = React.useState<RemoteOption[]>([]);
  const [recommended, setRecommended] = React.useState<RemoteOption[]>([]);
  const [resolvedLabel, setResolvedLabel] = React.useState<RemoteOption | null>(null);
  const [total, setTotal] = React.useState(0);
  const [hasMore, setHasMore] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const wrapRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  React.useEffect(() => {
    if (!value || !resolveOption) { setResolvedLabel(null); return; }
    const ctrl = new AbortController();
    void resolveOption(value, ctrl.signal).then((opt) => { if (!ctrl.signal.aborted) setResolvedLabel(opt); }).catch(() => {});
    return () => ctrl.abort();
  }, [value, resolveOption]);

  React.useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      void fetchPage({ query, page, pageSize, signal: ctrl.signal })
        .then((res) => {
          if (ctrl.signal.aborted) return;
          setOptions((prev) => (page === 1 ? res.options : [...prev, ...res.options]));
          if (page === 1) setRecommended(res.recommended);
          setTotal(res.total);
          setHasMore(res.hasMore);
        })
        .catch(() => {})
        .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    }, page === 1 && query ? debounceMs : 0);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [open, query, page, pageSize, debounceMs, fetchPage]);

  const activeOpt = options.find((o) => o.value === value) ?? resolvedLabel;

  const renderOpt = (opt: RemoteOption, keyPfx: string) => (
    <button
      key={`${keyPfx}-${opt.value}`}
      type="button"
      role="option"
      aria-selected={opt.value === value}
      disabled={opt.disabled}
      onClick={() => { if (!opt.disabled) { onChange(opt.value); setResolvedLabel(opt); setOpen(false); } }}
      className={`flex w-full items-start justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
        opt.value === value ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-surface-muted'
      }`}
    >
      <div className="min-w-0">
        <div className="truncate font-medium">{opt.label}</div>
        {opt.disabled && opt.disabledReason ? (
          <div className="text-[10px] text-warning">{opt.disabledReason}</div>
        ) : opt.description ? (
          <div className="truncate text-[10px] text-muted-foreground">{opt.description}</div>
        ) : null}
      </div>
      {opt.badge ? <Badge tone="neutral">{opt.badge}</Badge> : null}
    </button>
  );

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
        <span className={`truncate ${activeOpt || value ? '' : 'text-muted-foreground'}`}>
          {activeOpt ? activeOpt.label : value || placeholder}
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          {clearable && value ? (
            <span role="button" tabIndex={0} aria-label="Clear selection" onClick={(e) => { e.stopPropagation(); onChange(''); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onChange(''); } }} className="rounded p-0.5 text-muted-foreground hover:bg-surface-muted">
              <Icon name="x" size={12} />
            </span>
          ) : null}
          <Icon name="chevrons-up-down" size={14} className="text-muted-foreground" />
        </span>
      </button>

      {open ? (
        <div role="listbox" aria-label={ariaLabel ?? 'Remote options'} className="absolute start-0 top-10 z-50 min-w-[280px] w-full rounded-lg border border-border bg-surface p-2 shadow-xl space-y-2">
          <div className="relative">
            <Icon name="search" size={13} className="pointer-events-none absolute start-2.5 top-2.5 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-md border border-border bg-surface ps-8 pe-2 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
          <div className="max-h-60 overflow-y-auto space-y-1">
            {recommended.length > 0 && !query ? (
              <div className="space-y-0.5 pb-1 border-b border-border">
                <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Recommended</div>
                {recommended.map((o) => renderOpt(o, 'rec'))}
              </div>
            ) : null}
            {options.map((o) => renderOpt(o, 'opt'))}
            {!loading && options.length === 0 ? <div className="py-4 text-center text-xs text-muted-foreground">No server records matched.</div> : null}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2 text-[11px] text-muted-foreground">
            <span>Server-paged ({options.length}/{total})</span>
            {hasMore ? (
              <Button size="sm" hierarchy="secondary" loading={loading} onClick={() => setPage((p) => p + 1)}>Load more</Button>
            ) : footerActionLabel ? (
              <Button size="sm" hierarchy="tertiary" onClick={() => { setOpen(false); onFooterAction?.(); }}>
                <Icon name="plus" size={12} /> {footerActionLabel}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
