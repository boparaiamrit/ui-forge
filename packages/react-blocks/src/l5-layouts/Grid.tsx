import * as React from 'react';
import { normalizeGridRatio, snapFitRem, snapGap, snapSpan } from '@ui-forge/contracts';

export interface GridProps {
  cols?: number;
  fit?: number;
  ratio?: readonly number[];
  gap?: number;
  span?: number | 'full';
  className?: string;
  children?: React.ReactNode;
}

export function Grid({ cols, fit, ratio, gap = 4, span, className = '', children }: GridProps) {
  const ratioParts = ratio && ratio.length >= 2 ? normalizeGridRatio(ratio) : null;
  const attrs: Record<string, string | undefined> = {
    'data-slot': 'grid',
    'data-gap': snapGap(gap),
    'data-span': snapSpan(span),
  };

  if (ratioParts) {
    attrs['data-ratio'] = String(ratioParts.length);
    ratioParts.forEach((part, idx) => {
      attrs[`data-c${idx + 1}`] = String(part);
    });
  } else if (fit !== undefined) {
    attrs['data-fit'] = snapFitRem(fit);
  } else {
    attrs['data-cols'] = String(Math.max(1, Math.min(12, Math.round(cols ?? 1))));
  }

  return (
    <div {...attrs} className={className}>
      {children}
    </div>
  );
}
