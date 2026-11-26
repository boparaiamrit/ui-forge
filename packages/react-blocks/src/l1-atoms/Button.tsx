import * as React from 'react';
import type { ButtonHierarchy } from '@ui-forge/contracts';

export interface ButtonProps {
  children?: React.ReactNode;
  hierarchy?: ButtonHierarchy;
  size?: 'sm' | 'md';
  disabled?: boolean;
  loading?: boolean;
  type?: 'button' | 'submit' | 'reset';
  ariaLabel?: string;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

const HIERARCHY_CLASSES: Record<ButtonHierarchy, string> = {
  primary: 'bg-primary text-primary-foreground hover:opacity-90 border border-transparent shadow-xs',
  secondary: 'bg-surface text-foreground hover:bg-surface-muted border border-border',
  tertiary: 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-surface-muted border border-transparent',
  destructive: 'bg-transparent text-destructive hover:bg-destructive/10 border border-transparent',
};

export function Button({
  children,
  hierarchy = 'secondary',
  size = 'md',
  disabled = false,
  loading = false,
  type = 'button',
  ariaLabel,
  className = '',
  onClick,
}: ButtonProps) {
  const sizeClass = size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3.5 text-sm';
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 cursor-pointer ${sizeClass} ${HIERARCHY_CLASSES[hierarchy]} ${className}`}
    >
      {loading ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      {children}
    </button>
  );
}
