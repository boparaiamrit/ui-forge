import * as React from 'react';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'primary' | 'neutral' | 'good';
}

const SIZE_MAP = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
};

const TONE_MAP = {
  primary: 'bg-primary/15 text-primary border-primary/25',
  neutral: 'bg-surface-muted text-foreground border-border',
  good: 'bg-success/15 text-success border-success/25',
};

function initialsFrom(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .map((p) => p.replace(/^[^a-zA-Z0-9\u0600-\u06FF\u0900-\u097F]+/, ''))
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export function Avatar({ name, src, size = 'md', tone = 'primary' }: AvatarProps) {
  const [imgFailed, setImgFailed] = React.useState(false);

  return (
    <span
      title={name}
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-semibold select-none ${SIZE_MAP[size]} ${TONE_MAP[tone]}`}
    >
      {src && !imgFailed ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        initialsFrom(name)
      )}
    </span>
  );
}
