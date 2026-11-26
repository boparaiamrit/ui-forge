import type { OptionItem } from '@ui-forge/contracts';
import { Checkbox } from '../l1-atoms/Checkbox';

export interface CheckboxGroupFieldProps {
  values: readonly string[];
  options: readonly OptionItem[];
  disabled?: boolean;
  onChange: (nextValues: string[]) => void;
}

export function CheckboxGroupField({
  values,
  options,
  disabled = false,
  onChange,
}: CheckboxGroupFieldProps) {
  const toggle = (val: string, checked: boolean) => {
    if (checked) {
      if (!values.includes(val)) onChange([...values, val]);
    } else {
      onChange(values.filter((item) => item !== val));
    }
  };

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {options.map((opt) => {
        const checked = values.includes(opt.value);
        const inputId = `chk-${opt.value}`;
        return (
          <label
            key={opt.value}
            htmlFor={inputId}
            className={`flex items-center gap-2.5 rounded-md border px-3 py-2 text-xs transition-colors cursor-pointer ${checked ? 'border-primary/50 bg-primary/5 text-foreground' : 'border-border bg-surface text-foreground hover:bg-surface-muted/40'}`}
          >
            <Checkbox
              id={inputId}
              checked={checked}
              disabled={disabled || opt.disabled}
              onCheckedChange={(next) => toggle(opt.value, next)}
            />
            <span className="font-medium">{opt.label}</span>
          </label>
        );
      })}
    </div>
  );
}
