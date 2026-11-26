export interface InputProps {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  type?: 'text' | 'email' | 'number' | 'password' | 'search';
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
  ariaLabel?: string;
  dir?: 'ltr' | 'rtl' | 'auto';
  className?: string;
}

export function Input({
  value,
  onChange,
  onBlur,
  type = 'text',
  placeholder,
  disabled = false,
  invalid = false,
  id,
  ariaLabel,
  dir,
  className = '',
}: InputProps) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      dir={dir}
      disabled={disabled}
      placeholder={placeholder}
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      className={`h-9 w-full rounded-md border bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 ${invalid ? 'border-destructive' : 'border-border'} ${className}`}
    />
  );
}
