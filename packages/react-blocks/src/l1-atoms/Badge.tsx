import * as React from 'react';

export type BadgeTone = 'neutral' | 'primary' | 'good' | 'warn' | 'danger';

export interface BadgeProps {
  children?: React.ReactNode;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-surface-muted text-foreground border-border',
  primary: 'bg-primary/10 text-primary border-primary/25',
  good: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
  warn: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
  danger: 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25',
};

export function Badge({ children, tone = 'neutral', size = 'sm', className = '' }: BadgeProps) {
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <span className={`inline-flex items-center rounded-full border font-medium leading-none whitespace-nowrap ${pad} ${TONE_CLASSES[tone]} ${className}`}>
      {children}
    </span>
  );
}
