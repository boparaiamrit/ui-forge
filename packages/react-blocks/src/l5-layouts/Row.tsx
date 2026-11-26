import * as React from 'react';
import { snapGap, snapSpan, type LayoutAlign, type LayoutJustify } from '@ui-forge/contracts';

export interface RowProps {
  gap?: number;
  align?: LayoutAlign;
  justify?: LayoutJustify;
  wrap?: boolean;
  scrollOnPhones?: boolean;
  span?: number | 'full';
  className?: string;
  children?: React.ReactNode;
}

export function Row({
  gap = 4,
  align,
  justify,
  wrap = false,
  scrollOnPhones = false,
  span,
  className = '',
  children,
}: RowProps) {
  return (
    <div
      data-slot="row"
      data-gap={snapGap(gap)}
      data-align={align}
      data-justify={justify}
      data-wrap={wrap || scrollOnPhones ? 'true' : undefined}
      data-scroll-phone={scrollOnPhones ? 'true' : undefined}
      data-span={snapSpan(span)}
      className={className}
    >
      {children}
    </div>
  );
}
