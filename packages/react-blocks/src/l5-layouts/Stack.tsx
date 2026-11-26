import * as React from 'react';
import { snapGap, snapSpan, type LayoutAlign } from '@ui-forge/contracts';

export interface StackProps {
  gap?: number;
  align?: LayoutAlign;
  span?: number | 'full';
  className?: string;
  children?: React.ReactNode;
}

export function Stack({ gap = 4, align, span, className = '', children }: StackProps) {
  return (
    <div
      data-slot="stack"
      data-gap={snapGap(gap)}
      data-align={align}
      data-span={snapSpan(span)}
      className={className}
    >
      {children}
    </div>
  );
}
