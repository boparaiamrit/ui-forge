import * as React from 'react';
import { snapSpan, type ContainerSize } from '@ui-forge/contracts';

export interface ContainerProps {
  size?: ContainerSize;
  span?: number | 'full';
  className?: string;
  children?: React.ReactNode;
}

export function Container({ size = 'lg', span, className = '', children }: ContainerProps) {
  return (
    <div data-slot="container" data-size={size} data-span={snapSpan(span)} className={className}>
      {children}
    </div>
  );
}
