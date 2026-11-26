import * as React from 'react';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import {
  buildQueryKey,
  collectInfiniteFeeds,
  collectUiRegions,
  downgradeUiNode,
  emitToast,
  executeMutation,
  executeQuery,
  normalizeGridRatio,
  resolveBindValue,
  resolveParamsBindings,
  resolveTemplate,
  snapFitRem,
  snapGap,
  UI_NODE_VOCAB_VERSION,
  UiNodeSchema,
  type ActivityFeedItem,
  type RoleProfile,
  type UiAction,
  type UiInfiniteFeedNode,
  type UiNode,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Avatar } from '../l1-atoms/Avatar';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Flag } from '../l1-atoms/Flag';
import { Icon } from '../l1-atoms/Icon';
import { Kbd } from '../l1-atoms/Kbd';
import { Meter } from '../l1-atoms/Meter';
import { ProgressBar } from '../l1-atoms/ProgressBar';
import { QrCode } from '../l1-atoms/QrCode';
import { Separator } from '../l1-atoms/Separator';
import { Skeleton } from '../l1-atoms/Skeleton';
import { Sparkline } from '../l1-atoms/Sparkline';
import { UserText } from '../l1-atoms/UserText';
import { Alert } from '../l2-molecules/Alert';
import { DropZone } from '../l2-molecules/DropZone';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { Gauge } from '../l2-molecules/Gauge';
import { HoverCard } from '../l2-molecules/HoverCard';
import { InfiniteScroll } from '../l2-molecules/InfiniteScroll';
import { MarkdownView } from '../l2-molecules/MarkdownView';
import { Popover } from '../l2-molecules/Popover';
import { StatTile } from '../l2-molecules/StatTile';
import { ActivityFeed } from '../l3-compounds/ActivityFeed';
import { RibbonBar } from '../l3-compounds/RibbonBar';

export type UiNodeWidgetSpec = Extract<WidgetSpec, { type: 'ui-node' }>;

export interface UiNodeWidgetProps {
  spec: UiNodeWidgetSpec;
  workspaceId: string;
  role?: RoleProfile;
  onNavigate?: (to: string) => void;
}

interface FeedBucket {
  items: ActivityFeedItem[];
  nextCursor?: string;
  hasMore: boolean;
  loading: boolean;
}

export function UiNodeWidget({ spec, workspaceId, role = 'admin', onNavigate }: UiNodeWidgetProps) {
  const queryClient = useQueryClient();
  const [state, setState] = React.useState<Record<string, string | boolean | number>>(() => ({ ...spec.initialState }));
  const [busyAckId, setBusyAckId] = React.useState<string | null>(null);
  const [feeds, setFeeds] = React.useState<Record<string, FeedBucket>>({});

  const regions = React.useMemo(() => collectUiRegions(spec.root), [spec.root]);
  const infiniteFeeds = React.useMemo(() => collectInfiniteFeeds(spec.root), [spec.root]);

  const loadFeedPage = React.useCallback(
    async (node: UiInfiniteFeedNode, reset: boolean) => {
      let cursorToUse: string | undefined;
      setFeeds((prev) => {
        const cur = prev[node.endpoint];
        cursorToUse = reset ? undefined : cur?.nextCursor;
        const prevItems = cur && !reset ? cur.items : [];
        return { ...prev, [node.endpoint]: { items: prevItems, nextCursor: cursorToUse, hasMore: cur ? cur.hasMore : true, loading: true } };
      });
      try {
        const res = await executeQuery<{ items: ActivityFeedItem[]; nextCursor?: string; hasMore?: boolean }>({
          protocol: node.protocol ?? 'navree-api',
          endpoint: node.endpoint,
          operationId: node.operationId,
          workspaceId,
          cursor: cursorToUse,
          pageSize: node.pageSize ?? 3,
        });
        setFeeds((prev) => {
          const cur = prev[node.endpoint];
          const existing = cur && !reset ? cur.items : [];
          const seen = new Set(existing.map((i) => i.id));
          const merged = [...existing, ...res.items.filter((i) => !seen.has(i.id))];
          return { ...prev, [node.endpoint]: { items: merged, nextCursor: res.nextCursor, hasMore: Boolean(res.hasMore), loading: false } };
        });
      } catch (err) {
        setFeeds((prev) => {
          const cur = prev[node.endpoint];
          return { ...prev, [node.endpoint]: { items: cur ? cur.items : [], hasMore: false, loading: false } };
        });
        emitToast({ tone: 'danger', title: 'Feed load failed', description: err instanceof Error ? err.message : 'Error' });
      }
    },
    [workspaceId],
  );

  React.useEffect(() => {
    for (const f of infiniteFeeds) void loadFeedPage(f, true);
  }, [infiniteFeeds, loadFeedPage]);

  const regionQueries = useQueries({
    queries: regions.map((r) => {
      const resolvedParams = resolveParamsBindings(r.params, { state });
      return {
        queryKey: buildQueryKey(r.queryKey, workspaceId, resolvedParams),
        staleTime: 15_000,
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          executeQuery<Record<string, unknown>>({
            protocol: r.protocol,
            endpoint: r.endpoint,
            service: r.service,
            rpcMethod: r.rpcMethod,
            operationId: r.operationId,
            workspaceId,
            params: resolvedParams,
            signal,
          }),
      };
    }),
  });

  const regionMap = React.useMemo(() => {
    const map = new Map<string, (typeof regionQueries)[number]>();
    regions.forEach((r, idx) => { const q = regionQueries[idx]; if (q) map.set(r.id, q); });
    return map;
  }, [regions, regionQueries]);

  const mutation = useMutation({
    mutationFn: (act: Extract<UiAction, { kind: 'mutate' }>) =>
      executeMutation({
        protocol: act.protocol,
        endpoint: act.endpoint,
        service: act.service,
        rpcMethod: act.rpcMethod,
        operationId: act.operationId,
        method: act.method,
        workspaceId,
        payload: act.payload,
      }),
    onSuccess: (res, act) => {
      setBusyAckId(null);
      emitToast({ tone: 'good', title: 'Action succeeded', description: act.successMessage ?? res.message });
      for (const qk of act.invalidateKeys) void queryClient.invalidateQueries({ queryKey: qk });
    },
    onError: (err) => {
      setBusyAckId(null);
      emitToast({ tone: 'danger', title: 'Action failed', description: err.message });
    },
  });

  const runAction = (action: UiAction) => {
    if (action.kind === 'navigate') { onNavigate?.(action.to); return; }
    if (action.kind === 'set-state') { setState((prev) => ({ ...prev, [action.key]: action.value })); return; }
    if (action.kind === 'toggle-state') { setState((prev) => ({ ...prev, [action.key]: !prev[action.key] })); return; }
    if (action.kind === 'toast') { emitToast({ tone: action.tone, title: action.title, description: action.description }); return; }
    if (action.kind === 'copy') {
      void navigator.clipboard?.writeText(action.text);
      emitToast({ tone: 'info', title: action.label ?? 'Copied', description: action.text });
      return;
    }
    if (action.kind === 'mutate') mutation.mutate(action);
  };

  const renderNode = (rawNode: UiNode, key: string, dataCtx?: Record<string, unknown>): React.ReactNode => {
    const node = rawNode.t === 'unknown' ? downgradeUiNode(rawNode, UI_NODE_VOCAB_VERSION) : rawNode;
    const ctx = { state, data: dataCtx };
    const tpl = (s: string) => resolveTemplate(s, ctx);

    switch (node.t) {
      case 'stack':
        return <div key={key} data-slot="stack" data-gap={snapGap(node.gap)} data-align={node.align}>{node.children.map((c, i) => renderNode(c, `${key}-s${i}`, dataCtx))}</div>;
      case 'row':
        return <div key={key} data-slot="row" data-gap={snapGap(node.gap)} data-align={node.align ?? 'center'} data-justify={node.justify} data-wrap={node.wrap ? 'true' : undefined}>{node.children.map((c, i) => renderNode(c, `${key}-r${i}`, dataCtx))}</div>;
      case 'grid': {
        const ratio = node.ratio ? normalizeGridRatio(node.ratio) : null;
        return (
          <div
            key={key} data-slot="grid" data-gap={snapGap(node.gap)}
            data-cols={!ratio && !node.fit && node.cols ? String(node.cols) : undefined}
            data-fit={!ratio && node.fit ? snapFitRem(node.fit) : undefined}
            data-ratio={ratio ? String(ratio.length) : undefined}
            data-c1={ratio?.[0] !== undefined ? String(ratio[0]) : undefined}
            data-c2={ratio?.[1] !== undefined ? String(ratio[1]) : undefined}
            data-c3={ratio?.[2] !== undefined ? String(ratio[2]) : undefined}
            data-c4={ratio?.[3] !== undefined ? String(ratio[3]) : undefined}
          >
            {node.children.map((c, i) => renderNode(c, `${key}-g${i}`, dataCtx))}
          </div>
        );
      }
      case 'card':
        return (
          <CardSurface key={key} elevated padded={node.padded !== false} className="space-y-3 min-w-0">
            {node.title || node.badge ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  {node.title ? <h3 className="text-sm font-semibold text-foreground">{tpl(node.title)}</h3> : null}
                  {node.subtitle ? <p className="text-xs text-muted-foreground">{tpl(node.subtitle)}</p> : null}
                </div>
                {node.badge ? <Badge tone={node.badgeTone ?? 'primary'}>{tpl(node.badge)}</Badge> : null}
              </div>
            ) : null}
            {node.children.map((c, i) => renderNode(c, `${key}-c${i}`, dataCtx))}
          </CardSurface>
        );
      case 'adaptive':
        return (
          <div key={key} data-slot="adaptive" className="min-w-0">
            <div className="md:hidden">{renderNode(node.compact, `${key}-compact`, dataCtx)}</div>
            <div className="hidden md:block">{renderNode(node.wide, `${key}-wide`, dataCtx)}</div>
          </div>
        );
      case 'layers':
        return <div key={key} data-slot="layers" className="relative min-w-0">{node.children.map((c, i) => renderNode(c, `${key}-l${i}`, dataCtx))}</div>;
      case 'spacer':
        return <div key={key} className={node.size === 'lg' ? 'h-6' : node.size === 'sm' ? 'h-2' : 'h-4'} />;
      case 'divider':
        return <Separator key={key} />;
      case 'ribbon':
        return <RibbonBar key={key} id={node.id} tabs={node.tabs} state={state} role={role} onAction={runAction} onStateChange={(k, v) => setState((prev) => ({ ...prev, [k]: v }))} />;
      case 'heading': {
        const cls = node.level === 1 ? 'text-base font-bold' : node.level === 3 ? 'text-xs font-semibold uppercase tracking-wide text-muted-foreground' : 'text-sm font-semibold';
        return <div key={key} className={`${cls} text-foreground`}>{tpl(node.text)}</div>;
      }
      case 'text':
        return <p key={key} className={`text-xs ${node.muted ? 'text-muted-foreground' : 'text-foreground'} ${node.mono ? 'font-mono' : ''}`}>{tpl(node.value)}</p>;
      case 'user-text':
        return <UserText key={key} text={tpl(node.text)} />;
      case 'badge':
        return <Badge key={key} tone={node.tone ?? 'neutral'}>{tpl(node.text)}</Badge>;
      case 'avatar':
        return <Avatar key={key} name={tpl(node.name)} size={node.size ?? 'sm'} />;
      case 'icon':
        return <Icon key={key} name={node.name} size={node.size ?? 16} />;
      case 'flag':
        return <Flag key={key} code={tpl(node.code)} size={node.size ?? 'sm'} />;
      case 'qr':
        return <QrCode key={key} value={tpl(node.value)} sizePx={node.sizePx ?? 140} label={node.label} />;
      case 'progress':
        return <ProgressBar key={key} value={node.value} max={node.max ?? 100} label={node.label} tone={node.tone ?? 'primary'} showValue />;
      case 'meter':
        return <Meter key={key} segments={node.segments} showLegend={node.showLegend !== false} />;
      case 'sparkline':
        return <Sparkline key={key} values={node.values} tone={node.tone ?? 'primary'} label={node.label} />;
      case 'figure':
        return <StatTile key={key} label={tpl(node.label)} value={tpl(node.value)} delta={node.delta ? tpl(node.delta) : undefined} tone={node.tone ?? 'neutral'} />;
      case 'gauge':
        return <Gauge key={key} value={node.value} min={node.min} max={node.max} label={node.label ? tpl(node.label) : undefined} unit={node.unit} tone={node.tone ?? 'primary'} />;
      case 'markdown':
        return <MarkdownView key={key} content={tpl(node.content)} />;
      case 'alert':
        return <Alert key={key} title={tpl(node.title)} description={node.description ? tpl(node.description) : undefined} tone={node.tone ?? 'primary'} dismissible={node.dismissible} />;
      case 'popover':
        return <Popover key={key} triggerLabel={tpl(node.triggerLabel)} title={node.title ? tpl(node.title) : undefined} align={node.align}>{node.children.map((c, i) => renderNode(c, `${key}-p${i}`, dataCtx))}</Popover>;
      case 'hover-card':
        return <HoverCard key={key} triggerLabel={tpl(node.triggerLabel)} title={node.title ? tpl(node.title) : undefined} subtitle={node.subtitle ? tpl(node.subtitle) : undefined}>{node.children.map((c, i) => renderNode(c, `${key}-hc${i}`, dataCtx))}</HoverCard>;
      case 'drop-zone':
        return (
          <DropZone
            key={key} endpoint={node.endpoint} workspaceId={workspaceId} accept={node.accept}
            label={node.label} hint={node.hint} maxFiles={node.maxFiles}
            onUploaded={(fs) => emitToast({ tone: 'good', title: 'Batch staged', description: `Uploaded ${fs.length} file(s) via multipart DropZone.` })}
          />
        );
      case 'infinite-feed': {
        const bucket = feeds[node.endpoint] ?? { items: [], hasMore: false, loading: true };
        return (
          <InfiniteScroll
            key={key} hasMore={bucket.hasMore} loading={bucket.loading}
            maxHeightPx={node.maxHeightPx ?? 320}
            onLoadMore={() => void loadFeedPage(node, false)}
          >
            <ActivityFeed items={bucket.items} emptyTitle={node.emptyTitle} />
          </InfiniteScroll>
        );
      }
      case 'button':
        return (
          <Button key={key} size="sm" hierarchy={node.hierarchy ?? 'secondary'} onClick={() => runAction(node.action)}>
            {node.icon ? <Icon name={node.icon} size={13} /> : null}
            {tpl(node.label)}
          </Button>
        );
      case 'kbd':
        return <Kbd key={key} keys={node.keys} />;
      case 'activity-feed': {
        const bound = node.itemsBind ? resolveBindValue(node.itemsBind, ctx) : node.items;
        const items = Array.isArray(bound) ? (bound as ActivityFeedItem[]) : [];
        return (
          <ActivityFeed
            key={key} items={items} busyId={busyAckId} emptyTitle={node.emptyTitle}
            onAcknowledge={node.ackEndpoint ? (item) => {
              setBusyAckId(item.id);
              mutation.mutate({
                kind: 'mutate', protocol: node.ackProtocol ?? 'navree-api', endpoint: node.ackEndpoint!,
                method: 'POST', payload: { id: item.id }, invalidateKeys: regions.map((r) => r.queryKey),
                successMessage: `Acknowledged "${item.summary}".`,
              });
            } : undefined}
          />
        );
      }
      case 'region': {
        const q = regionMap.get(node.id);
        if (!q || q.isPending) return <Skeleton key={key} variant="ui-node" />;
        if (q.isError) return <ErrorCard key={key} title={`Region error (${node.id})`} message={q.error.message} widgetId={node.id} onRetry={() => void q.refetch()} />;
        const payload = q.data;
        if ((node.mode ?? 'bind') === 'server-tree') {
          const parsed = UiNodeSchema.safeParse(payload && typeof payload === 'object' && 'node' in payload ? (payload as { node: unknown }).node : payload);
          if (!parsed.success) return <ErrorCard key={key} title="Invalid server UiNode" message={parsed.error.message} widgetId={node.id} />;
          return <div key={key} data-ui-region={node.id} data-protocol={node.protocol ?? 'navree-native'}>{renderNode(parsed.data, `${key}-srv`, payload)}</div>;
        }
        return <div key={key} data-ui-region={node.id} data-protocol={node.protocol ?? 'rest'}>{node.child ? renderNode(node.child, `${key}-reg`, payload) : null}</div>;
      }
      case 'unknown':
        return null;
    }
  };

  return <div data-ui-node-widget="true" className="min-w-0">{renderNode(spec.root, 'root')}</div>;
}
