import * as React from 'react';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';
import { ProgressBar } from '../l1-atoms/ProgressBar';

export interface PasswordInputProps {
  id?: string;
  value: string;
  placeholder?: string;
  showStrength?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  onChange: (value: string) => void;
}

function passwordScore(pw: string): { score: number; label: string; tone: 'danger' | 'warn' | 'good' } {
  let pts = 0;
  if (pw.length >= 8) pts += 30;
  if (pw.length >= 12) pts += 20;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) pts += 20;
  if (/\d/.test(pw)) pts += 15;
  if (/[^A-Za-z0-9]/.test(pw)) pts += 15;
  if (pts < 45) return { score: pts, label: 'Weak', tone: 'danger' };
  if (pts < 75) return { score: pts, label: 'Fair', tone: 'warn' };
  return { score: pts, label: 'Strong', tone: 'good' };
}

export function PasswordInput({
  id,
  value,
  placeholder = 'Enter secret...',
  showStrength = true,
  disabled = false,
  invalid = false,
  onChange,
}: PasswordInputProps) {
  const [revealed, setRevealed] = React.useState(false);
  const strength = passwordScore(value);

  return (
    <div className="space-y-1.5">
      <div className="relative flex items-center">
        <Input
          id={id}
          type={revealed ? 'text' : 'password'}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          invalid={invalid}
          dir="ltr"
          className="pe-9"
          onChange={onChange}
        />
        <button
          type="button"
          aria-label={revealed ? 'Hide password' : 'Show password'}
          onClick={() => setRevealed((r) => !r)}
          className="absolute end-2 inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <Icon name={revealed ? 'eye-off' : 'eye'} size={14} />
        </button>
      </div>
      {showStrength && value.length > 0 ? (
        <ProgressBar value={strength.score} label={`Strength: ${strength.label}`} tone={strength.tone} />
      ) : null}
    </div>
  );
}
