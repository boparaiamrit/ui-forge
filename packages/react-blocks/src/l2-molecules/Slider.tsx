import { Badge } from '../l1-atoms/Badge';

export interface SliderProps {
  id?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  ariaLabel?: string;
  onChange: (value: number) => void;
}

export function Slider({
  id,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  disabled = false,
  ariaLabel = 'Slider value',
  onChange,
}: SliderProps) {
  const numeric = Number.isFinite(value) ? value : min;
  return (
    <div id={id} className="flex items-center gap-3 py-1">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={numeric}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 flex-1 cursor-pointer accent-primary disabled:opacity-50"
      />
      <Badge tone="neutral">
        <span className="tabular-nums">{numeric}{unit}</span>
      </Badge>
    </div>
  );
}
