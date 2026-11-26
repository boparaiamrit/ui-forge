import * as React from 'react';
import { foldLocalizedDigits } from '@ui-forge/contracts';

export interface InputOtpProps {
  id?: string;
  value: string;
  length?: number;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function InputOtp({
  id,
  value,
  length = 6,
  disabled = false,
  onChange,
}: InputOtpProps) {
  const inputsRef = React.useRef<(HTMLInputElement | null)[]>([]);
  const normalized = foldLocalizedDigits(value).replace(/\D/g, '').slice(0, length);
  const chars = Array.from({ length }, (_, idx) => normalized[idx] ?? '');

  const updateAt = (idx: number, raw: string) => {
    const digits = foldLocalizedDigits(raw).replace(/\D/g, '');
    if (!digits) {
      const next = [...chars];
      next[idx] = '';
      onChange(next.join(''));
      return;
    }
    const next = [...chars];
    for (let i = 0; i < digits.length && idx + i < length; i += 1) {
      next[idx + i] = digits[i]!;
    }
    onChange(next.join(''));
    const nextFocus = Math.min(length - 1, idx + digits.length);
    inputsRef.current[nextFocus]?.focus();
  };

  return (
    <div id={id} dir="ltr" className="inline-flex items-center gap-1.5" role="group" aria-label="One-time passcode">
      {chars.map((ch, idx) => (
        <input
          key={idx}
          ref={(el) => { inputsRef.current[idx] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={length}
          disabled={disabled}
          value={ch}
          aria-label={`Digit ${idx + 1}`}
          onChange={(e) => updateAt(idx, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !chars[idx] && idx > 0) {
              inputsRef.current[idx - 1]?.focus();
            }
          }}
          className="h-10 w-9 rounded-md border border-border bg-surface text-center font-mono text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        />
      ))}
    </div>
  );
}
