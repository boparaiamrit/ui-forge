import type { SkeletonVariant } from '@ui-forge/contracts';

export interface SkeletonProps {
  variant?: SkeletonVariant | 'line';
  height?: string;
  width?: string;
  className?: string;
}

export function Skeleton({ variant = 'line', height, width, className = '' }: SkeletonProps) {
  if (variant === 'kpi-row') {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="rounded-lg border border-border bg-surface p-4 space-y-3">
            <div className="hf-skeleton h-3.5 w-24" />
            <div className="hf-skeleton h-7 w-20" />
            <div className="hf-skeleton h-3 w-16" />
          </div>
        ))}
      </div>
    );
  }
  if (variant === 'chart') {
    return (
      <div className="rounded-lg border border-border bg-surface p-5 space-y-4" aria-busy="true">
        <div className="hf-skeleton h-4 w-48" />
        <div className="hf-skeleton h-56 w-full" />
      </div>
    );
  }
  if (variant === 'table') {
    return (
      <div className="rounded-lg border border-border bg-surface p-4 space-y-3" aria-busy="true">
        <div className="flex justify-between gap-3">
          <div className="hf-skeleton h-9 w-64" />
          <div className="hf-skeleton h-9 w-32" />
        </div>
        {[0, 1, 2, 3, 4].map((n) => (
          <div key={n} className="hf-skeleton h-10 w-full" />
        ))}
      </div>
    );
  }
  if (variant === 'wizard') {
    return (
      <div className="rounded-lg border border-border bg-surface p-5 space-y-4" aria-busy="true">
        <div className="flex gap-3">
          <div className="hf-skeleton h-7 w-28" />
          <div className="hf-skeleton h-7 w-28" />
        </div>
        <div className="hf-skeleton h-9 w-full" />
        <div className="hf-skeleton h-9 w-full" />
      </div>
    );
  }
  if (variant === 'editor') {
    return (
      <div className="rounded-lg border border-border bg-surface p-4 space-y-3" aria-busy="true">
        <div className="hf-skeleton h-10 w-full" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="hf-skeleton h-64 w-full" />
          <div className="hf-skeleton h-64 w-full" />
        </div>
      </div>
    );
  }
  if (variant === 'gallery' || variant === 'kanban' || variant === 'telemetry' || variant === 'media-tools') {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((n) => (
          <div key={n} className="rounded-lg border border-border bg-surface p-4 space-y-3">
            <div className="hf-skeleton h-28 w-full" />
            <div className="hf-skeleton h-4 w-3/4" />
            <div className="hf-skeleton h-3 w-1/2" />
          </div>
        ))}
      </div>
    );
  }
  if (variant === 'flow' || variant === 'geo-map' || variant === 'org-chart' || variant === 'ai-chat' || variant === 'voice-console' || variant === 'ui-node') {
    return (
      <div className="rounded-lg border border-border bg-surface p-5 space-y-3" aria-busy="true">
        <div className="hf-skeleton h-4 w-44" />
        <div className="hf-skeleton h-64 w-full" />
      </div>
    );
  }
  if (variant === 'form' || variant === 'detail' || variant === 'rule-builder' || variant === 'card') {
    return (
      <div className="rounded-lg border border-border bg-surface p-5 space-y-4" aria-busy="true">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="space-y-2">
            <div className="hf-skeleton h-3.5 w-28" />
            <div className="hf-skeleton h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div
      className={`hf-skeleton ${className}`}
      style={{ height: height ?? '1rem', width: width ?? '100%' }}
      aria-busy="true"
    />
  );
}
