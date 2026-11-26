import { Icon } from '../l1-atoms/Icon';

export interface ToggleGroupOption {
  value: string;
  label: string;
  icon?: string;
}

export interface ToggleGroupProps {
  value: string;
  options: readonly ToggleGroupOption[];
  ariaLabel?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function ToggleGroup({
  value,
  options,
  ariaLabel = 'Toggle group',
  disabled = false,
  onChange,
}: ToggleGroupProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-slot="toggle-group"
      className="inline-flex items-center rounded-md border border-border bg-surface-muted/50 p-0.5"
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
              active
                ? 'bg-surface text-primary shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {opt.icon ? <Icon name={opt.icon} size={13} /> : null}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
