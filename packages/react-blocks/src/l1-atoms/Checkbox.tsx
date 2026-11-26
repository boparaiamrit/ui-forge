import { ICON_PATHS } from '@ui-forge/contracts';

export interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  onCheckedChange: (checked: boolean) => void;
}

export function Checkbox({
  checked,
  indeterminate = false,
  disabled = false,
  id,
  ariaLabel,
  onCheckedChange,
}: CheckboxProps) {
  const active = checked || indeterminate;
  return (
    <button
      id={id}
      type="button"
      role="checkbox"
      disabled={disabled}
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      onClick={() => onCheckedChange(!checked)}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer ${
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface'
      }`}
    >
      {active ? (
        <svg
          viewBox="0 0 24 24"
          width="12"
          height="12"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: indeterminate ? ICON_PATHS.minus : ICON_PATHS.check }}
        />
      ) : null}
    </button>
  );
}
