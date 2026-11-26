import * as React from 'react';
import { computeGaugeGeometry } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';

export interface GaugeProps {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  unit?: string;
  tone?: 'primary' | 'good' | 'warn' | 'danger';
}

const STROKE_MAP = {
  primary: 'var(--hf-primary)',
  good: 'var(--hf-success)',
  warn: 'var(--hf-warning)',
  danger: 'var(--hf-destructive)',
};

const STATUS_LABEL = {
  primary: 'Active',
  good: 'Healthy',
  warn: 'Elevated',
  danger: 'Critical',
};

export function Gauge({
  value,
  min = 0,
  max = 100,
  label = 'Score',
  unit = '/ 100',
  tone = 'good',
}: GaugeProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const geo = computeGaugeGeometry(value, min, max);
  const stroke = STROKE_MAP[tone];
  const isPercent = unit.trim() === '%';

  return (
    <div data-slot="gauge" className="flex min-h-[168px] flex-col items-center justify-center gap-1.5">
      <svg viewBox="0 0 220 172" className="h-[156px] w-[204px] overflow-visible" role="img" aria-label={`${label}: ${value} ${unit}`}>
        <defs>
          <linearGradient id={`gauge-grad-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.65" />
            <stop offset="100%" stopColor={stroke} stopOpacity="1" />
          </linearGradient>
        </defs>

        <path d={geo.outerRingPath} fill="none" stroke="var(--hf-border)" strokeWidth="1" strokeDasharray="2 3" opacity="0.7" />
        <path d={geo.trackPath} fill="none" stroke="var(--hf-surface-muted)" strokeWidth="12" strokeLinecap="round" />

        {geo.ticks.map((tk, idx) => (
          <line
            key={idx}
            x1={tk.x1}
            y1={tk.y1}
            x2={tk.x2}
            y2={tk.y2}
            stroke={tk.active ? stroke : 'var(--hf-muted-foreground)'}
            strokeWidth={tk.major ? 1.8 : 1}
            strokeLinecap="round"
            opacity={tk.active ? (tk.major ? 0.9 : 0.45) : tk.major ? 0.35 : 0.18}
          />
        ))}

        {geo.arcPath ? (
          <>
            <path d={geo.arcPath} fill="none" stroke={stroke} strokeWidth="18" strokeLinecap="round" opacity="0.14" />
            <path d={geo.arcPath} fill="none" stroke={`url(#gauge-grad-${uid})`} strokeWidth="12" strokeLinecap="round" />
            <circle cx={geo.needleX} cy={geo.needleY} r="9" fill={stroke} opacity="0.2" />
            <circle cx={geo.needleX} cy={geo.needleY} r="5.5" fill="var(--hf-surface)" stroke={stroke} strokeWidth="3" />
          </>
        ) : null}

        <text x="110" y="106" textAnchor="middle" className="fill-foreground text-[34px] font-bold tracking-tight tabular-nums">
          {value}
          {isPercent ? <tspan className="fill-muted-foreground text-base font-semibold">%</tspan> : null}
        </text>
        {!isPercent ? (
          <text x="110" y="126" textAnchor="middle" className="fill-muted-foreground text-[11px] font-medium tabular-nums">
            {unit}
          </text>
        ) : (
          <text x="110" y="125" textAnchor="middle" className="fill-muted-foreground text-[10px] font-semibold uppercase tracking-wider">
            {STATUS_LABEL[tone]}
          </text>
        )}

        <text x={geo.minPos.x} y={geo.minPos.y} textAnchor="middle" className="fill-muted-foreground text-[10px] tabular-nums" opacity="0.75">
          {min}
        </text>
        <text x={geo.maxPos.x} y={geo.maxPos.y} textAnchor="middle" className="fill-muted-foreground text-[10px] tabular-nums" opacity="0.75">
          {max}
        </text>
      </svg>

      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-foreground">{label}</span>
        {!isPercent ? <Badge tone={tone}>{STATUS_LABEL[tone]}</Badge> : null}
      </div>
    </div>
  );
}
