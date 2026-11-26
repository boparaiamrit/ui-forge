import { resolveIconMarkup, type IconName } from '@ui-forge/contracts';

export interface IconProps {
  name: IconName | string;
  size?: number;
  className?: string;
  label?: string;
}

export function Icon({ name, size = 16, className = '', label }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
      className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: resolveIconMarkup(name) }}
    />
  );
}
