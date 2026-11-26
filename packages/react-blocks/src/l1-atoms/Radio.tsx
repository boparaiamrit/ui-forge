export interface RadioProps {
  value: string;
  checked: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  onSelect: (value: string) => void;
}

export function Radio({ value, checked, disabled = false, name, id, onSelect }: RadioProps) {
  return (
    <button
      id={id}
      type="button"
      role="radio"
      name={name}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onSelect(value)}
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer ${checked ? 'border-primary bg-surface' : 'border-border bg-surface hover:border-primary/60'}`}
    >
      {checked ? <span className="h-2 w-2 rounded-full bg-primary" /> : null}
    </button>
  );
}
