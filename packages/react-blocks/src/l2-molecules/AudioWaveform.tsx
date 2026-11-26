import { computeWaveformBars } from '@ui-forge/contracts';

export interface AudioWaveformProps {
  active: boolean;
  muted?: boolean;
  phase?: number;
  label?: string;
}

export function AudioWaveform({
  active,
  muted = false,
  phase = 0,
  label = 'Voice audio waveform',
}: AudioWaveformProps) {
  const bars = computeWaveformBars(phase, active, muted, 32);
  const w = 320;
  const h = 56;
  const step = w / bars.length;

  return (
    <div data-slot="audio-waveform" className="rounded-lg border border-border bg-surface-muted/40 px-3 py-2">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-14 w-full"
        role="img"
        aria-label={label}
      >
        {bars.map((pct, idx) => {
          const barH = Math.max(4, Math.round((pct / 100) * (h - 8)));
          const y = Math.round((h - barH) / 2);
          return (
            <rect
              key={idx}
              x={idx * step + 2}
              y={y}
              width={Math.max(3, step - 4)}
              height={barH}
              rx={2}
              fill={muted ? 'var(--hf-warning)' : active ? 'var(--hf-primary)' : 'var(--hf-muted-fg)'}
              fillOpacity={active ? 0.9 : 0.35}
            />
          );
        })}
      </svg>
    </div>
  );
}
