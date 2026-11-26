<script setup lang="ts">
import { computed, h, onMounted, ref, watch, type VNode } from 'vue';
import { useMutation, useQueries, useQueryClient } from '@tanstack/vue-query';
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
import Avatar from '../l1-atoms/Avatar.vue';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Flag from '../l1-atoms/Flag.vue';
import Icon from '../l1-atoms/Icon.vue';
import Kbd from '../l1-atoms/Kbd.vue';
import Meter from '../l1-atoms/Meter.vue';
import ProgressBar from '../l1-atoms/ProgressBar.vue';
import QrCode from '../l1-atoms/QrCode.vue';
import Separator from '../l1-atoms/Separator.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import Sparkline from '../l1-atoms/Sparkline.vue';
import UserText from '../l1-atoms/UserText.vue';
import Alert from '../l2-molecules/Alert.vue';
import DropZone from '../l2-molecules/DropZone.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import Gauge from '../l2-molecules/Gauge.vue';
import HoverCard from '../l2-molecules/HoverCard.vue';
import InfiniteScroll from '../l2-molecules/InfiniteScroll.vue';
import MarkdownView from '../l2-molecules/MarkdownView.vue';
import Popover from '../l2-molecules/Popover.vue';
import StatTile from '../l2-molecules/StatTile.vue';
import ActivityFeed from '../l3-compounds/ActivityFeed.vue';
import RibbonBar from '../l3-compounds/RibbonBar.vue';

export type UiNodeWidgetSpec = Extract<WidgetSpec, { type: 'ui-node' }>;

interface FeedBucket {
  items: ActivityFeedItem[];
  nextCursor?: string;
  hasMore: boolean;
  loading: boolean;
}

const props = withDefaults(
  defineProps<{ spec: UiNodeWidgetSpec; workspaceId: string; role?: RoleProfile }>(),
  { role: 'admin' },
);

const emit = defineEmits<{ navigate: [to: string] }>();
const queryClient = useQueryClient();
const state = ref<Record<string, string | boolean | number>>({ ...props.spec.initialState });
const busyAckId = ref<string | null>(null);
const feeds = ref<Record<string, FeedBucket>>({});

const regions = computed(() => collectUiRegions(props.spec.root));
const infiniteFeeds = computed(() => collectInfiniteFeeds(props.spec.root));

async function loadFeedPage(node: UiInfiniteFeedNode, reset: boolean) {
  const cur = feeds.value[node.endpoint];
  const cursor = reset ? undefined : cur?.nextCursor;
  const startItems = cur && !reset ? cur.items : [];
  feeds.value = {
    ...feeds.value,
    [node.endpoint]: { items: startItems, nextCursor: cursor, hasMore: cur ? cur.hasMore : true, loading: true },
  };
  try {
    const res = await executeQuery<{ items: ActivityFeedItem[]; nextCursor?: string; hasMore?: boolean }>({
      protocol: node.protocol ?? 'navree-api',
      endpoint: node.endpoint,
      operationId: node.operationId,
      workspaceId: props.workspaceId,
      cursor,
      pageSize: node.pageSize ?? 3,
    });
    const latest = feeds.value[node.endpoint];
    const existing = latest && !reset ? latest.items : [];
    const seen = new Set(existing.map((i) => i.id));
    feeds.value = {
      ...feeds.value,
      [node.endpoint]: {
        items: [...existing, ...res.items.filter((i) => !seen.has(i.id))],
        nextCursor: res.nextCursor,
        hasMore: Boolean(res.hasMore),
        loading: false,
      },
    };
  } catch (err) {
    const latest = feeds.value[node.endpoint];
    feeds.value = { ...feeds.value, [node.endpoint]: { items: latest ? latest.items : [], hasMore: false, loading: false } };
    emitToast({ tone: 'danger', title: 'Feed load failed', description: err instanceof Error ? err.message : 'Error' });
  }
}

const bootFeeds = () => { for (const f of infiniteFeeds.value) void loadFeedPage(f, true); };
onMounted(bootFeeds);
watch(() => props.workspaceId, bootFeeds);

const regionQueries = useQueries({
  queries: computed(() =>
    regions.value.map((r) => {
      const resolvedParams = resolveParamsBindings(r.params, { state: state.value });
      return {
        queryKey: buildQueryKey(r.queryKey, props.workspaceId, resolvedParams),
        staleTime: 15_000,
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          executeQuery<Record<string, unknown>>({
            protocol: r.protocol,
            endpoint: r.endpoint,
            service: r.service,
            rpcMethod: r.rpcMethod,
            operationId: r.operationId,
            workspaceId: props.workspaceId,
            params: resolvedParams,
            signal,
          }),
      };
    }),
  ),
});

const mutation = useMutation({
  mutationFn: (act: Extract<UiAction, { kind: 'mutate' }>) =>
    executeMutation({
      protocol: act.protocol, endpoint: act.endpoint, service: act.service, rpcMethod: act.rpcMethod,
      operationId: act.operationId, method: act.method, workspaceId: props.workspaceId, payload: act.payload,
    }),
  onSuccess: (res, act) => {
    busyAckId.value = null;
    emitToast({ tone: 'good', title: 'Action succeeded', description: act.successMessage ?? res.message });
    for (const qk of act.invalidateKeys) void queryClient.invalidateQueries({ queryKey: qk });
  },
  onError: (err) => {
    busyAckId.value = null;
    emitToast({ tone: 'danger', title: 'Action failed', description: err.message });
  },
});

function runAction(action: UiAction) {
  if (action.kind === 'navigate') { emit('navigate', action.to); return; }
  if (action.kind === 'set-state') { state.value = { ...state.value, [action.key]: action.value }; return; }
  if (action.kind === 'toggle-state') { state.value = { ...state.value, [action.key]: !state.value[action.key] }; return; }
  if (action.kind === 'toast') { emitToast({ tone: action.tone, title: action.title, description: action.description }); return; }
  if (action.kind === 'copy') {
    void navigator.clipboard?.writeText(action.text);
    emitToast({ tone: 'info', title: action.label ?? 'Copied', description: action.text });
    return;
  }
  if (action.kind === 'mutate') mutation.mutate(action);
}

function renderNode(rawNode: UiNode, key: string, dataCtx?: Record<string, unknown>): VNode {
  const node = rawNode.t === 'unknown' ? downgradeUiNode(rawNode, UI_NODE_VOCAB_VERSION) : rawNode;
  const ctx = { state: state.value, data: dataCtx };
  const tpl = (s: string) => resolveTemplate(s, ctx);

  switch (node.t) {
    case 'stack':
      return h('div', { key, 'data-slot': 'stack', 'data-gap': snapGap(node.gap), 'data-align': node.align }, node.children.map((c, i) => renderNode(c, `${key}-s${i}`, dataCtx)));
    case 'row':
      return h('div', { key, 'data-slot': 'row', 'data-gap': snapGap(node.gap), 'data-align': node.align ?? 'center', 'data-justify': node.justify, 'data-wrap': node.wrap ? 'true' : undefined }, node.children.map((c, i) => renderNode(c, `${key}-r${i}`, dataCtx)));
    case 'grid': {
      const ratio = node.ratio ? normalizeGridRatio(node.ratio) : null;
      return h(
        'div',
        {
          key, 'data-slot': 'grid', 'data-gap': snapGap(node.gap),
          'data-cols': !ratio && !node.fit && node.cols ? String(node.cols) : undefined,
          'data-fit': !ratio && node.fit ? snapFitRem(node.fit) : undefined,
          'data-ratio': ratio ? String(ratio.length) : undefined,
          'data-c1': ratio?.[0] !== undefined ? String(ratio[0]) : undefined,
          'data-c2': ratio?.[1] !== undefined ? String(ratio[1]) : undefined,
          'data-c3': ratio?.[2] !== undefined ? String(ratio[2]) : undefined,
          'data-c4': ratio?.[3] !== undefined ? String(ratio[3]) : undefined,
        },
        node.children.map((c, i) => renderNode(c, `${key}-g${i}`, dataCtx)),
      );
    }
    case 'card':
      return h(CardSurface, { key, elevated: true, padded: node.padded !== false, className: 'space-y-3 min-w-0' }, {
        default: () => [
          node.title || node.badge
            ? h('div', { class: 'flex flex-wrap items-center justify-between gap-2' }, [
                h('div', { class: 'min-w-0' }, [
                  node.title ? h('h3', { class: 'text-sm font-semibold text-foreground' }, tpl(node.title)) : null,
                  node.subtitle ? h('p', { class: 'text-xs text-muted-foreground' }, tpl(node.subtitle)) : null,
                ]),
                node.badge ? h(Badge, { tone: node.badgeTone ?? 'primary' }, { default: () => tpl(node.badge!) }) : null,
              ])
            : null,
          ...node.children.map((c, i) => renderNode(c, `${key}-c${i}`, dataCtx)),
        ],
      });
    case 'adaptive':
      return h('div', { key, 'data-slot': 'adaptive', class: 'min-w-0' }, [
        h('div', { class: 'md:hidden' }, [renderNode(node.compact, `${key}-compact`, dataCtx)]),
        h('div', { class: 'hidden md:block' }, [renderNode(node.wide, `${key}-wide`, dataCtx)]),
      ]);
    case 'layers':
      return h('div', { key, 'data-slot': 'layers', class: 'relative min-w-0' }, node.children.map((c, i) => renderNode(c, `${key}-l${i}`, dataCtx)));
    case 'spacer':
      return h('div', { key, class: node.size === 'lg' ? 'h-6' : node.size === 'sm' ? 'h-2' : 'h-4' });
    case 'divider':
      return h(Separator, { key });
    case 'ribbon':
      return h(RibbonBar, { key, id: node.id, tabs: node.tabs, state: state.value, role: props.role, onAction: runAction, onStateChange: (k: string, v: string | boolean | number) => { state.value = { ...state.value, [k]: v }; } });
    case 'heading': {
      const cls = node.level === 1 ? 'text-base font-bold' : node.level === 3 ? 'text-xs font-semibold uppercase tracking-wide text-muted-foreground' : 'text-sm font-semibold';
      return h('div', { key, class: `${cls} text-foreground` }, tpl(node.text));
    }
    case 'text':
      return h('p', { key, class: `text-xs ${node.muted ? 'text-muted-foreground' : 'text-foreground'} ${node.mono ? 'font-mono' : ''}` }, tpl(node.value));
    case 'user-text':
      return h(UserText, { key, text: tpl(node.text) });
    case 'badge':
      return h(Badge, { key, tone: node.tone ?? 'neutral' }, { default: () => tpl(node.text) });
    case 'avatar':
      return h(Avatar, { key, name: tpl(node.name), size: node.size ?? 'sm' });
    case 'icon':
      return h(Icon, { key, name: node.name, size: node.size ?? 16 });
    case 'flag':
      return h(Flag, { key, code: tpl(node.code), size: node.size ?? 'sm' });
    case 'qr':
      return h(QrCode, { key, value: tpl(node.value), sizePx: node.sizePx ?? 140, label: node.label });
    case 'progress':
      return h(ProgressBar, { key, value: node.value, max: node.max ?? 100, label: node.label, tone: node.tone ?? 'primary', showValue: true });
    case 'meter':
      return h(Meter, { key, segments: node.segments, showLegend: node.showLegend !== false });
    case 'sparkline':
      return h(Sparkline, { key, values: node.values, tone: node.tone ?? 'primary', label: node.label });
    case 'figure':
      return h(StatTile, { key, label: tpl(node.label), value: tpl(node.value), delta: node.delta ? tpl(node.delta) : undefined, tone: node.tone ?? 'neutral' });
    case 'gauge':
      return h(Gauge, { key, value: node.value, min: node.min, max: node.max, label: node.label ? tpl(node.label) : undefined, unit: node.unit, tone: node.tone ?? 'primary' });
    case 'markdown':
      return h(MarkdownView, { key, content: tpl(node.content) });
    case 'alert':
      return h(Alert, { key, title: tpl(node.title), description: node.description ? tpl(node.description) : undefined, tone: node.tone ?? 'primary', dismissible: node.dismissible });
    case 'popover':
      return h(Popover, { key, triggerLabel: tpl(node.triggerLabel), title: node.title ? tpl(node.title) : undefined, align: node.align }, { default: () => node.children.map((c, i) => renderNode(c, `${key}-p${i}`, dataCtx)) });
    case 'hover-card':
      return h(HoverCard, { key, triggerLabel: tpl(node.triggerLabel), title: node.title ? tpl(node.title) : undefined, subtitle: node.subtitle ? tpl(node.subtitle) : undefined }, { default: () => node.children.map((c, i) => renderNode(c, `${key}-hc${i}`, dataCtx)) });
    case 'drop-zone':
      return h(DropZone, {
        key, endpoint: node.endpoint, workspaceId: props.workspaceId, accept: node.accept, label: node.label, hint: node.hint, maxFiles: node.maxFiles,
        onUploaded: (fs: unknown[]) => emitToast({ tone: 'good', title: 'Batch staged', description: `Uploaded ${fs.length} file(s) via multipart DropZone.` }),
      });
    case 'infinite-feed': {
      const bucket = feeds.value[node.endpoint] ?? { items: [], hasMore: false, loading: true };
      return h(
        InfiniteScroll,
        { key, hasMore: bucket.hasMore, loading: bucket.loading, maxHeightPx: node.maxHeightPx ?? 320, onLoadMore: () => void loadFeedPage(node, false) },
        { default: () => [h(ActivityFeed, { items: bucket.items, canAck: false, emptyTitle: node.emptyTitle })] },
      );
    }
    case 'button':
      return h(Button, { key, size: 'sm', hierarchy: node.hierarchy ?? 'secondary', onClick: () => runAction(node.action) }, { default: () => [node.icon ? h(Icon, { name: node.icon, size: 13 }) : null, tpl(node.label)] });
    case 'kbd':
      return h(Kbd, { key, keys: node.keys });
    case 'activity-feed': {
      const bound = node.itemsBind ? resolveBindValue(node.itemsBind, ctx) : node.items;
      const items = Array.isArray(bound) ? (bound as ActivityFeedItem[]) : [];
      return h(ActivityFeed, {
        key, items, busyId: busyAckId.value, emptyTitle: node.emptyTitle, canAck: Boolean(node.ackEndpoint),
        onAcknowledge: (item: ActivityFeedItem) => {
          if (!node.ackEndpoint) return;
          busyAckId.value = item.id;
          mutation.mutate({
            kind: 'mutate', protocol: node.ackProtocol ?? 'navree-api', endpoint: node.ackEndpoint,
            method: 'POST', payload: { id: item.id }, invalidateKeys: regions.value.map((r) => r.queryKey),
            successMessage: `Acknowledged "${item.summary}".`,
          });
        },
      });
    }
    case 'region': {
      const idx = regions.value.findIndex((r) => r.id === node.id);
      const q = idx >= 0 ? regionQueries.value[idx] : undefined;
      if (!q || q.isPending) return h(Skeleton, { key, variant: 'ui-node' });
      if (q.isError) return h(ErrorCard, { key, title: `Region error (${node.id})`, message: q.error?.message ?? 'Error', widgetId: node.id, onRetry: () => void q.refetch() });
      const payload = q.data as Record<string, unknown> | undefined;
      if ((node.mode ?? 'bind') === 'server-tree') {
        const parsed = UiNodeSchema.safeParse(payload && 'node' in payload ? payload.node : payload);
        if (!parsed.success) return h(ErrorCard, { key, title: 'Invalid server UiNode', message: parsed.error.message, widgetId: node.id });
        return h('div', { key, 'data-ui-region': node.id, 'data-protocol': node.protocol ?? 'navree-native' }, [renderNode(parsed.data, `${key}-srv`, payload)]);
      }
      return h('div', { key, 'data-ui-region': node.id, 'data-protocol': node.protocol ?? 'rest' }, node.child ? [renderNode(node.child, `${key}-reg`, payload)] : []);
    }
    case 'unknown':
      return h('div', { key });
  }
}

const RenderedTree = () => renderNode(props.spec.root, 'root');
</script>

<template>
  <div data-ui-node-widget="true" class="min-w-0">
    <RenderedTree />
  </div>
</template>
