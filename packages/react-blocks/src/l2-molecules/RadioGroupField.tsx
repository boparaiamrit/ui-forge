import type { OptionItem } from '@ui-forge/contracts';
import { Radio } from '../l1-atoms/Radio';

export interface RadioGroupFieldProps {
  name: string;
  value: string;
  options: readonly OptionItem[];
  orientation?: 'horizontal' | 'cards';
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function RadioGroupField({
  name,
  value,
  options,
  orientation = 'cards',
  disabled = false,
  onChange,
}: RadioGroupFieldProps) {
  const layoutClass =
    orientation === 'horizontal'
      ? 'flex flex-wrap items-center gap-2'
      : 'grid grid-cols-1 gap-2 sm:grid-cols-2';

  return (
    <div role="radiogroup" className={layoutClass}>
      {options.map((opt) => {
        const isChecked = opt.value === value;
        if (orientation === 'horizontal') {
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isChecked}
              disabled={disabled || opt.disabled}
              onClick={() => onChange(opt.value)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${isChecked ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface text-muted-foreground hover:text-foreground'}`}
            >
              <span className={`h-2 w-2 rounded-full ${isChecked ? 'bg-primary' : 'bg-border'}`} />
              {opt.label}
            </button>
          );
        }
        return (
          <div
            key={opt.value}
            onClick={() => {
              if (!disabled && !opt.disabled) onChange(opt.value);
            }}
            className={`flex items-start gap-2.5 rounded-lg border p-3 transition-colors cursor-pointer ${isChecked ? 'border-primary bg-primary/5' : 'border-border bg-surface hover:bg-surface-muted/40'}`}
          >
            <div className="mt-0.5">
              <Radio
                name={name}
                value={opt.value}
                checked={isChecked}
                disabled={disabled || opt.disabled}
                onSelect={onChange}
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-foreground">{opt.label}</div>
              {opt.description ? (
                <div className="text-[11px] text-muted-foreground">{opt.description}</div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
