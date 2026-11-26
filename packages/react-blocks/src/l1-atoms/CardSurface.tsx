import * as React from 'react';

export interface CardSurfaceProps {
  children?: React.ReactNode;
  padded?: boolean;
  elevated?: boolean;
  className?: string;
}

export function CardSurface({
  children,
  padded = true,
  elevated = false,
  className = '',
}: CardSurfaceProps) {
  return (
    <section
      className={`rounded-lg border border-border bg-surface text-foreground ${padded ? 'p-4' : ''} ${elevated ? 'shadow-sm' : ''} ${className}`}
    >
      {children}
    </section>
  );
}
