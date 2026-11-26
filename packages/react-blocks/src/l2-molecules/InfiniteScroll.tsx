import * as React from 'react';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';
import { Skeleton } from '../l1-atoms/Skeleton';

export interface InfiniteScrollProps {
  hasMore: boolean;
  loading: boolean;
  minHeightPx?: number;
  maxHeightPx?: number;
  loadMoreLabel?: string;
  endLabel?: string;
  onLoadMore: () => void;
  children: React.ReactNode;
}

export function InfiniteScroll({
  hasMore,
  loading,
  minHeightPx = 220,
  maxHeightPx = 380,
  loadMoreLabel = 'Load more (cursor)',
  endLabel = 'All records loaded',
  onLoadMore,
  children,
}: InfiniteScrollProps) {
  const sentinelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loading || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onLoadMore();
      },
      { rootMargin: '80px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loading, onLoadMore]);

  return (
    <div
      data-slot="infinite-scroll"
      style={{ minHeight: `${minHeightPx}px`, maxHeight: `${maxHeightPx}px` }}
      className="hf-scroll-area overflow-y-auto rounded-lg border border-border bg-surface"
    >
      <div>{children}</div>
      <div ref={sentinelRef} className="flex flex-col items-center justify-center gap-2 border-t border-border/60 bg-surface-muted/30 px-3 py-2.5 text-xs">
        {loading ? (
          <div className="w-full max-w-xs"><Skeleton variant="line" height="28px" /></div>
        ) : hasMore ? (
          <Button size="sm" hierarchy="secondary" onClick={onLoadMore}>
            <Icon name="refresh" size={12} />
            {loadMoreLabel}
          </Button>
        ) : (
          <span className="text-[11px] font-medium text-muted-foreground">{endLabel}</span>
        )}
      </div>
    </div>
  );
}
