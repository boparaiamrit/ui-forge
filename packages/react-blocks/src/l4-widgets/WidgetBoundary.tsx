import * as React from 'react';
import type { ErrorPolicy, LoadingMode, SkeletonVariant } from '@ui-forge/contracts';
import { Skeleton } from '../l1-atoms/Skeleton';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';
import { ErrorCard } from '../l2-molecules/ErrorCard';

export interface WidgetBoundaryProps {
  widgetId: string;
  title?: string;
  loadingMode: LoadingMode;
  skeleton: SkeletonVariant;
  errorPolicy?: ErrorPolicy;
  allowFaultTest?: boolean;
  children?: React.ReactNode;
}

interface NativeBoundaryProps {
  resetKey: number;
  renderFallback: (error: Error, reset: () => void) => React.ReactNode;
  onReset: () => void;
  children?: React.ReactNode;
}

interface NativeBoundaryState {
  error: Error | null;
}

class LocalErrorBoundary extends React.Component<NativeBoundaryProps, NativeBoundaryState> {
  override state: NativeBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): NativeBoundaryState {
    return { error };
  }

  override componentDidUpdate(prevProps: NativeBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  private readonly reset = () => {
    this.setState({ error: null });
    this.props.onReset();
  };

  override render() {
    if (this.state.error) {
      return this.props.renderFallback(this.state.error, this.reset);
    }
    return this.props.children;
  }
}

function FaultTrigger({ widgetId }: { widgetId: string }): React.ReactNode {
  throw new Error(`Simulated render crash inside widget "${widgetId}".`);
}

export function WidgetBoundary({
  widgetId,
  title,
  loadingMode,
  skeleton,
  errorPolicy = 'isolate',
  allowFaultTest = true,
  children,
}: WidgetBoundaryProps) {
  const [simulatedCrash, setSimulatedCrash] = React.useState(false);
  const [resetKey, setResetKey] = React.useState(0);
  const [isVisible, setIsVisible] = React.useState(loadingMode !== 'onVisible');
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (loadingMode !== 'onVisible' || isVisible) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '120px' },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [loadingMode, isVisible]);

  const renderFallback = (error: Error, reset: () => void) => {
    if (errorPolicy === 'silent') return null;
    return (
      <ErrorCard
        title={title ? `${title} failed to render` : 'Widget error'}
        message={error.message || String(error)}
        widgetId={widgetId}
        onRetry={() => {
          setSimulatedCrash(false);
          setResetKey((k) => k + 1);
          reset();
        }}
      />
    );
  };

  return (
    <div ref={sentinelRef} data-widget-id={widgetId} data-loading-mode={loadingMode} className="space-y-1.5">
      {allowFaultTest ? (
        <div className="flex items-center justify-end gap-2 px-0.5">
          <Badge tone="neutral">L4 · {loadingMode}</Badge>
          <Button
            size="sm"
            hierarchy="destructive"
            onClick={() => setSimulatedCrash(true)}
            className="h-6 px-2 text-[11px]"
          >
            <Icon name="flame" size={12} />
            Simulate Crash
          </Button>
        </div>
      ) : null}
      <LocalErrorBoundary
        resetKey={resetKey}
        renderFallback={renderFallback}
        onReset={() => setSimulatedCrash(false)}
      >
        {!isVisible ? (
          <Skeleton variant={skeleton} />
        ) : (
          <React.Suspense fallback={<Skeleton variant={skeleton} />}>
            {simulatedCrash ? <FaultTrigger widgetId={widgetId} /> : children}
          </React.Suspense>
        )}
      </LocalErrorBoundary>
    </div>
  );
}
