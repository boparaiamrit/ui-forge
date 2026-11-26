import * as React from 'react';

export interface LabelProps {
  children?: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  className?: string;
}

export function Label({ children, htmlFor, required = false, className = '' }: LabelProps) {
  return (
    <label htmlFor={htmlFor} className={`block text-xs font-medium text-foreground ${className}`}>
      {children}
      {required ? <span className="ms-0.5 text-destructive">*</span> : null}
    </label>
  );
}
