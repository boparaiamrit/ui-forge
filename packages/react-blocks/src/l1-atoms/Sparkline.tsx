import * as React from 'react';
import { computeSparklineGeometry } from '@ui-forge/contracts';

export interface SparklineProps {
  values: readonly number[];
  width?: number;
  height?: number;
  tone?: 'primary' | 'good' | 'warn' | 'danger';
  label?: string;
  className?: string;
}

const STROKE_VAR = {
  primary: 'var(--hf-primary)',
  good: 'var(--hf-success)',
  warn: 'var(--hf-warning)',
  danger: 'var(--hf-destructive)',
};

export function Sparkline({
  values,
  width = 140,
  height = 38,
  tone = 'primary',
  label = 'Trend sparkline',
  className = '',
}: SparklineProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const geo = computeSparklineGeometry(values, width, height);
  const stroke = STROKE_VAR[tone];

  return (
    <svg
      data-slot="sparkline"
      viewBox={`0 0 ${width} ${height}`}
      width={className ? undefined : width}
      height={className ? undefined : height}
      role="img"
      aria-label={label}
      className={`overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {geo.areaPath ? <path d={geo.areaPath} fill={`url(#spark-${uid})`} /> : null}
      {geo.linePath ? (
        <path d={geo.linePath} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
      {values.length > 0 ? (
        <>
          <circle cx={geo.lastX} cy={geo.lastY} r="5.5" fill={stroke} opacity="0.2" />
          <circle cx={geo.lastX} cy={geo.lastY} r="3" fill="var(--hf-surface)" stroke={stroke} strokeWidth="2" />
        </>
      ) : null}
    </svg>
  );
}
