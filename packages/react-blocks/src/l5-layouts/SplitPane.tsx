import * as React from 'react';
import { snapSpan } from '@ui-forge/contracts';
import { Icon } from '../l1-atoms/Icon';

export interface SplitPaneProps {
  id: string;
  direction?: 'horizontal' | 'vertical';
  initialPercent?: number;
  minPercent?: number;
  maxPercent?: number;
  collapsible?: boolean;
  primaryLabel?: string;
  secondaryLabel?: string;
  span?: number | 'full';
  primary: React.ReactNode;
  secondary: React.ReactNode;
  onResize?: (percent: number) => void;
}

export function SplitPane({
  id,
  direction = 'horizontal',
  initialPercent = 34,
  minPercent = 20,
  maxPercent = 75,
  collapsible = true,
  primaryLabel = 'Primary pane',
  secondaryLabel = 'Secondary pane',
  span,
  primary,
  secondary,
  onResize,
}: SplitPaneProps) {
  const storageKey = `hf-forge:split:${id}`;
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [percent, setPercent] = React.useState<number>(() => {
    try {
      const saved = typeof localStorage !== 'undefined' ? Number(localStorage.getItem(storageKey)) : NaN;
      return Number.isFinite(saved) && saved >= minPercent && saved <= maxPercent ? saved : initialPercent;
    } catch {
      return initialPercent;
    }
  });
  const [collapsed, setCollapsed] = React.useState(false);

  const commitPercent = React.useCallback(
    (raw: number) => {
      const clamped = Math.round(Math.max(minPercent, Math.min(maxPercent, raw)));
      setPercent(clamped);
      onResize?.(clamped);
      try {
        localStorage.setItem(storageKey, String(clamped));
      } catch {
        // ignore storage failures
      }
    },
    [minPercent, maxPercent, onResize, storageKey],
  );

  const startDrag = (e: React.PointerEvent) => {
    if (collapsed) return;
    e.preventDefault();
    const onMove = (ev: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const ratio =
        direction === 'horizontal'
          ? ((ev.clientX - rect.left) / rect.width) * 100
          : ((ev.clientY - rect.top) / rect.height) * 100;
      commitPercent(ratio);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      commitPercent(percent - 4);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      commitPercent(percent + 4);
    } else if (e.key === 'Home') {
      e.preventDefault();
      commitPercent(minPercent);
    } else if (e.key === 'End') {
      e.preventDefault();
      commitPercent(maxPercent);
    }
  };

  const isHoriz = direction === 'horizontal';

  return (
    <div
      ref={containerRef}
      data-slot="split-pane"
      data-split-id={id}
      data-split-percent={collapsed ? 0 : percent}
      data-span={snapSpan(span)}
      className={`flex min-w-0 gap-3 ${isHoriz ? 'flex-col lg:flex-row' : 'flex-col'}`}
    >
      {!collapsed ? (
        <div
          aria-label={primaryLabel}
          data-split-primary={direction}
          className="min-w-0 shrink-0"
          style={{ '--hf-split-basis': `${percent}%` } as React.CSSProperties}
        >
          {primary}
        </div>
      ) : null}

      <div
        role="separator"
        tabIndex={0}
        aria-orientation={isHoriz ? 'vertical' : 'horizontal'}
        aria-label={`Resize ${primaryLabel} and ${secondaryLabel}`}
        aria-valuemin={minPercent}
        aria-valuemax={maxPercent}
        aria-valuenow={collapsed ? 0 : percent}
        onPointerDown={startDrag}
        onKeyDown={handleKeyDown}
        className={`group flex shrink-0 items-center justify-center gap-1 rounded-md border border-transparent hover:border-border hover:bg-surface-muted/70 focus-visible:outline-2 focus-visible:outline-ring ${
          isHoriz ? 'hidden lg:flex lg:w-4 lg:flex-col cursor-col-resize' : 'h-4 w-full cursor-row-resize'
        }`}
      >
        <Icon name="grip-vertical" size={14} className={`text-muted-foreground ${isHoriz ? '' : 'rotate-90'}`} />
        {collapsible ? (
          <button
            type="button"
            aria-label={collapsed ? `Expand ${primaryLabel}` : `Collapse ${primaryLabel}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setCollapsed((c) => !c)}
            className="rounded p-0.5 text-muted-foreground hover:bg-surface hover:text-foreground cursor-pointer"
          >
            <Icon name={collapsed ? 'panel-left-open' : 'panel-left-close'} size={12} />
          </button>
        ) : null}
      </div>

      <div aria-label={secondaryLabel} className="min-w-0 flex-1">
        {secondary}
      </div>
    </div>
  );
}
