import * as React from 'react';
import { COUNTRIES, formatPhoneE164, lookupCountry, splitPhoneE164 } from '@ui-forge/contracts';
import { Flag } from '../l1-atoms/Flag';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';

export interface PhoneInputProps {
  id?: string;
  value: string;
  placeholder?: string;
  disabled?: boolean;
  onChange: (e164: string) => void;
}

export function PhoneInput({
  id,
  value,
  placeholder = '50 123 4567',
  disabled = false,
  onChange,
}: PhoneInputProps) {
  const split = React.useMemo(() => splitPhoneE164(value), [value]);
  const [countryCode, setCountryCode] = React.useState(split.countryCode);
  const [national, setNational] = React.useState(split.national);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const wrapRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const next = splitPhoneE164(value);
    setCountryCode(next.countryCode);
    setNational(next.national);
  }, [value]);

  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const active = lookupCountry(countryCode) ?? COUNTRIES[0]!;
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.dialCode.includes(q));
  }, [query]);

  return (
    <div ref={wrapRef} className="relative flex items-center gap-1.5" dir="ltr">
      <button
        type="button"
        disabled={disabled}
        aria-label="Country dial code"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted/50 cursor-pointer disabled:opacity-50"
      >
        <Flag code={active.code} size="xs" decorative />
        <span className="font-mono">{active.dialCode}</span>
        <Icon name="chevron-down" size={12} className="text-muted-foreground" />
      </button>

      <Input
        id={id}
        value={national}
        placeholder={placeholder}
        disabled={disabled}
        dir="ltr"
        onChange={(nextNat) => {
          setNational(nextNat);
          onChange(formatPhoneE164(countryCode, nextNat));
        }}
      />

      {open ? (
        <div role="listbox" aria-label="Countries" className="absolute start-0 top-10 z-50 w-64 rounded-lg border border-border bg-surface p-2 shadow-xl space-y-1.5">
          <Input value={query} placeholder="Search country or +code..." onChange={setQuery} />
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            {filtered.map((c) => (
              <button
                key={c.code}
                type="button"
                role="option"
                aria-selected={c.code === active.code}
                onClick={() => {
                  setCountryCode(c.code);
                  onChange(formatPhoneE164(c.code, national));
                  setOpen(false);
                  setQuery('');
                }}
                className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-surface-muted cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Flag code={c.code} size="xs" decorative />
                  <span className="truncate font-medium text-foreground">{c.name}</span>
                </span>
                <span className="font-mono text-muted-foreground">{c.dialCode}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
