import { z } from 'zod';

/**
 * L0 — Navree-Aligned Universal Closed JSON UI Tree Protocol (v5)
 *
 * Allows ANY component — simple Atoms, Molecules, Compounds, Tabbed Ribbons,
 * Activity Feeds, Adaptive mobile/desktop layouts, or multi-protocol data-fetching
 * Regions (REST / gRPC-Web / Navree API / Navree Native) — to be reconstructed
 * 100% from a validated, closed JSON/YAML tree on BOTH React 19 & Vue 3.5.
 *
 * Security invariants (modeled on navree-ui/src/genui/frame.rs & navree-native/src/vocab.rs):
 *  - Zero raw HTML, zero inline JS strings, zero eval.
 *  - Closed `t` node vocabulary + `unknown` node with `alt` fallback.
 *  - Hard MAX_UI_NODE_DEPTH (32) and MAX_UI_NODE_COUNT (1000) bounds.
 *  - Lossless version downgrade (`downgradeUiNode`) for older clients.
 */

export const UI_NODE_VOCAB_VERSION = 5 as const;
export const MAX_UI_NODE_DEPTH = 32 as const;
export const MAX_UI_NODE_COUNT = 1000 as const;

export const TransportProtocolSchema = z.enum([
  'rest',
  'grpc-web',
  'navree-api',
  'navree-native',
  'sse',
  'ws',
]);
export type TransportProtocol = z.infer<typeof TransportProtocolSchema>;

export const UiToneSchema = z.enum(['neutral', 'primary', 'good', 'warn', 'danger']);
export type UiTone = z.infer<typeof UiToneSchema>;

export const UiActionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('navigate'), to: z.string().startsWith('/') }),
  z.object({
    kind: z.literal('set-state'),
    key: z.string().min(1),
    value: z.union([z.string(), z.boolean(), z.number()]),
  }),
  z.object({ kind: z.literal('toggle-state'), key: z.string().min(1) }),
  z.object({
    kind: z.literal('mutate'),
    protocol: TransportProtocolSchema.default('rest'),
    endpoint: z.string().min(1),
    service: z.string().optional(),
    rpcMethod: z.string().optional(),
    operationId: z.string().optional(),
    method: z.enum(['POST', 'PATCH', 'PUT', 'DELETE']).default('POST'),
    payload: z.record(z.string(), z.unknown()).default({}),
    invalidateKeys: z.array(z.array(z.string())).default([]),
    successMessage: z.string().optional(),
  }),
  z.object({
    kind: z.literal('toast'),
    tone: z.enum(['info', 'good', 'warn', 'danger']).default('info'),
    title: z.string().min(1),
    description: z.string().optional(),
  }),
  z.object({ kind: z.literal('copy'), text: z.string(), label: z.string().optional() }),
]);
export type UiAction = z.infer<typeof UiActionSchema>;

export const RibbonItemSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('button'),
    id: z.string().min(1),
    label: z.string().min(1),
    icon: z.string().optional(),
    hierarchy: z.enum(['primary', 'secondary', 'tertiary', 'destructive']).default('secondary'),
    badge: z.string().optional(),
    permission: z.string().optional(),
    action: UiActionSchema,
  }),
  z.object({
    kind: z.literal('toggle-group'),
    id: z.string().min(1),
    stateKey: z.string().min(1),
    ariaLabel: z.string().min(1),
    options: z.array(z.object({ value: z.string(), label: z.string(), icon: z.string().optional() })).min(2),
  }),
  z.object({
    kind: z.literal('menu'),
    id: z.string().min(1),
    label: z.string().min(1),
    items: z
      .array(
        z.object({
          id: z.string().min(1),
          label: z.string().min(1),
          destructive: z.boolean().optional(),
          action: UiActionSchema,
        }),
      )
      .min(1),
  }),
  z.object({
    kind: z.literal('badge'),
    id: z.string().min(1),
    text: z.string().min(1),
    tone: UiToneSchema.default('neutral'),
  }),
]);
export type RibbonItemSpec = z.infer<typeof RibbonItemSchema>;

export const RibbonGroupSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  items: z.array(RibbonItemSchema).min(1),
});
export type RibbonGroupSpec = z.infer<typeof RibbonGroupSchema>;

export const RibbonTabSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  badge: z.string().optional(),
  groups: z.array(RibbonGroupSchema).min(1),
});
export type RibbonTabSpec = z.infer<typeof RibbonTabSchema>;

export interface ActivityFeedItem {
  id: string;
  actor: string;
  summary: string;
  detail?: string;
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical';
  countryCode?: string;
  protocol?: string;
  timestamp: string;
  acknowledged?: boolean;
}

export type UiNode =
  | { t: 'stack'; gap?: number; align?: 'start' | 'center' | 'end' | 'stretch'; children: UiNode[] }
  | { t: 'row'; gap?: number; align?: 'start' | 'center' | 'end'; justify?: 'start' | 'center' | 'end' | 'between'; wrap?: boolean; children: UiNode[] }
  | { t: 'grid'; cols?: number; fit?: number; ratio?: number[]; gap?: number; children: UiNode[] }
  | { t: 'card'; title?: string; subtitle?: string; badge?: string; badgeTone?: UiTone; padded?: boolean; children: UiNode[] }
  | { t: 'adaptive'; compact: UiNode; wide: UiNode }
  | { t: 'layers'; children: UiNode[] }
  | { t: 'spacer'; size?: 'sm' | 'md' | 'lg' }
  | { t: 'divider' }
  | { t: 'ribbon'; id: string; tabs: RibbonTabSpec[] }
  | { t: 'heading'; text: string; level?: 1 | 2 | 3 }
  | { t: 'text'; value: string; muted?: boolean; mono?: boolean }
  | { t: 'user-text'; text: string }
  | { t: 'badge'; text: string; tone?: UiTone }
  | { t: 'avatar'; name: string; size?: 'sm' | 'md' | 'lg' }
  | { t: 'icon'; name: string; size?: number }
  | { t: 'flag'; code: string; size?: 'xs' | 'sm' | 'md' }
  | { t: 'qr'; value: string; sizePx?: number; label?: string }
  | { t: 'progress'; value: number; max?: number; label?: string; tone?: 'primary' | 'good' | 'warn' | 'danger' }
  | { t: 'meter'; segments: { label: string; value: number; tone?: UiTone }[]; showLegend?: boolean }
  | { t: 'sparkline'; values: number[]; tone?: 'primary' | 'good' | 'warn' | 'danger'; label?: string }
  | { t: 'figure'; label: string; value: string; delta?: string; tone?: 'neutral' | 'good' | 'warn' | 'danger' }
  | { t: 'gauge'; value: number; min?: number; max?: number; label?: string; unit?: string; tone?: 'primary' | 'good' | 'warn' | 'danger' }
  | { t: 'markdown'; content: string }
  | { t: 'alert'; title: string; description?: string; tone?: UiTone; dismissible?: boolean }
  | { t: 'popover'; triggerLabel: string; title?: string; align?: 'start' | 'end'; children: UiNode[] }
  | { t: 'hover-card'; triggerLabel: string; title?: string; subtitle?: string; children: UiNode[] }
  | { t: 'drop-zone'; endpoint: string; accept?: string; label?: string; hint?: string; maxFiles?: number }
  | { t: 'infinite-feed'; endpoint: string; protocol?: TransportProtocol; operationId?: string; pageSize?: number; maxHeightPx?: number; emptyTitle?: string }
  | { t: 'button'; label: string; icon?: string; hierarchy?: 'primary' | 'secondary' | 'tertiary' | 'destructive'; action: UiAction }
  | { t: 'kbd'; keys: string[] }
  | { t: 'activity-feed'; itemsBind?: string; items?: ActivityFeedItem[]; ackEndpoint?: string; ackProtocol?: TransportProtocol; emptyTitle?: string }
  | {
      t: 'region';
      id: string;
      protocol?: TransportProtocol;
      endpoint: string;
      service?: string;
      rpcMethod?: string;
      operationId?: string;
      queryKey: string[];
      params?: Record<string, string | number | boolean>;
      mode?: 'bind' | 'server-tree';
      child?: UiNode;
    }
  | { t: 'unknown'; kind: string; alt?: UiNode };

export const UiNodeSchema: z.ZodType<UiNode> = z.lazy(() =>
  z.discriminatedUnion('t', [
    z.object({ t: z.literal('stack'), gap: z.number().int().min(0).max(16).optional(), align: z.enum(['start', 'center', 'end', 'stretch']).optional(), children: z.array(UiNodeSchema).min(1) }),
    z.object({ t: z.literal('row'), gap: z.number().int().min(0).max(16).optional(), align: z.enum(['start', 'center', 'end']).optional(), justify: z.enum(['start', 'center', 'end', 'between']).optional(), wrap: z.boolean().optional(), children: z.array(UiNodeSchema).min(1) }),
    z.object({ t: z.literal('grid'), cols: z.number().int().min(1).max(12).optional(), fit: z.number().int().min(8).max(24).optional(), ratio: z.array(z.number().int().min(1).max(12)).min(2).max(4).optional(), gap: z.number().int().min(0).max(16).optional(), children: z.array(UiNodeSchema).min(1) }),
    z.object({ t: z.literal('card'), title: z.string().optional(), subtitle: z.string().optional(), badge: z.string().optional(), badgeTone: UiToneSchema.optional(), padded: z.boolean().optional(), children: z.array(UiNodeSchema).min(1) }),
    z.object({ t: z.literal('adaptive'), compact: UiNodeSchema, wide: UiNodeSchema }),
    z.object({ t: z.literal('layers'), children: z.array(UiNodeSchema).min(1) }),
    z.object({ t: z.literal('spacer'), size: z.enum(['sm', 'md', 'lg']).optional() }),
    z.object({ t: z.literal('divider') }),
    z.object({ t: z.literal('ribbon'), id: z.string().min(1), tabs: z.array(RibbonTabSchema).min(1) }),
    z.object({ t: z.literal('heading'), text: z.string(), level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional() }),
    z.object({ t: z.literal('text'), value: z.string(), muted: z.boolean().optional(), mono: z.boolean().optional() }),
    z.object({ t: z.literal('user-text'), text: z.string() }),
    z.object({ t: z.literal('badge'), text: z.string(), tone: UiToneSchema.optional() }),
    z.object({ t: z.literal('avatar'), name: z.string(), size: z.enum(['sm', 'md', 'lg']).optional() }),
    z.object({ t: z.literal('icon'), name: z.string(), size: z.number().int().min(10).max(48).optional() }),
    z.object({ t: z.literal('flag'), code: z.string().min(2), size: z.enum(['xs', 'sm', 'md']).optional() }),
    z.object({ t: z.literal('qr'), value: z.string().min(1), sizePx: z.number().int().min(80).max(320).optional(), label: z.string().optional() }),
    z.object({ t: z.literal('progress'), value: z.number(), max: z.number().positive().optional(), label: z.string().optional(), tone: z.enum(['primary', 'good', 'warn', 'danger']).optional() }),
    z.object({ t: z.literal('meter'), segments: z.array(z.object({ label: z.string(), value: z.number().nonnegative(), tone: UiToneSchema.optional() })).min(1), showLegend: z.boolean().optional() }),
    z.object({ t: z.literal('sparkline'), values: z.array(z.number()).min(2), tone: z.enum(['primary', 'good', 'warn', 'danger']).optional(), label: z.string().optional() }),
    z.object({ t: z.literal('figure'), label: z.string(), value: z.string(), delta: z.string().optional(), tone: z.enum(['neutral', 'good', 'warn', 'danger']).optional() }),
    z.object({ t: z.literal('gauge'), value: z.number(), min: z.number().optional(), max: z.number().optional(), label: z.string().optional(), unit: z.string().optional(), tone: z.enum(['primary', 'good', 'warn', 'danger']).optional() }),
    z.object({ t: z.literal('markdown'), content: z.string() }),
    z.object({ t: z.literal('alert'), title: z.string(), description: z.string().optional(), tone: UiToneSchema.optional(), dismissible: z.boolean().optional() }),
    z.object({ t: z.literal('popover'), triggerLabel: z.string().min(1), title: z.string().optional(), align: z.enum(['start', 'end']).optional(), children: z.array(UiNodeSchema).min(1) }),
    z.object({ t: z.literal('hover-card'), triggerLabel: z.string().min(1), title: z.string().optional(), subtitle: z.string().optional(), children: z.array(UiNodeSchema).min(1) }),
    z.object({ t: z.literal('drop-zone'), endpoint: z.string().startsWith('/'), accept: z.string().optional(), label: z.string().optional(), hint: z.string().optional(), maxFiles: z.number().int().min(1).max(20).optional() }),
    z.object({ t: z.literal('infinite-feed'), endpoint: z.string().startsWith('/'), protocol: TransportProtocolSchema.optional(), operationId: z.string().optional(), pageSize: z.number().int().min(2).max(50).optional(), maxHeightPx: z.number().int().min(180).max(720).optional(), emptyTitle: z.string().optional() }),
    z.object({ t: z.literal('button'), label: z.string(), icon: z.string().optional(), hierarchy: z.enum(['primary', 'secondary', 'tertiary', 'destructive']).optional(), action: UiActionSchema }),
    z.object({ t: z.literal('kbd'), keys: z.array(z.string()).min(1) }),
    z.object({
      t: z.literal('activity-feed'),
      itemsBind: z.string().optional(),
      items: z
        .array(
          z.object({
            id: z.string(),
            actor: z.string(),
            summary: z.string(),
            detail: z.string().optional(),
            severity: z.enum(['info', 'low', 'medium', 'high', 'critical']),
            countryCode: z.string().optional(),
            protocol: z.string().optional(),
            timestamp: z.string(),
            acknowledged: z.boolean().optional(),
          }),
        )
        .optional(),
      ackEndpoint: z.string().optional(),
      ackProtocol: TransportProtocolSchema.optional(),
      emptyTitle: z.string().optional(),
    }),
    z.object({
      t: z.literal('region'),
      id: z.string().min(1),
      protocol: TransportProtocolSchema.optional(),
      endpoint: z.string().min(1),
      service: z.string().optional(),
      rpcMethod: z.string().optional(),
      operationId: z.string().optional(),
      queryKey: z.array(z.string().min(1)).min(1),
      params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
      mode: z.enum(['bind', 'server-tree']).optional(),
      child: UiNodeSchema.optional(),
    }),
    z.object({ t: z.literal('unknown'), kind: z.string(), alt: UiNodeSchema.optional() }),
  ]),
);

export const UI_NODE_SINCE: Record<string, number> = {
  stack: 1, row: 1, grid: 1, card: 1, spacer: 1, divider: 1,
  heading: 1, text: 1, 'user-text': 1, badge: 1, avatar: 1, icon: 1,
  progress: 1, alert: 1, button: 1, kbd: 1, figure: 1,
  flag: 3, meter: 3, sparkline: 3, gauge: 3,
  qr: 4, markdown: 4,
  ribbon: 5, 'activity-feed': 5, adaptive: 5, layers: 5, region: 5, popover: 5, 'hover-card': 5, 'drop-zone': 5, 'infinite-feed': 5,
};

export interface UiNodeDiagnostic {
  rule: string;
  message: string;
}

export interface UiRegionSpec {
  id: string;
  protocol: TransportProtocol;
  endpoint: string;
  service?: string;
  rpcMethod?: string;
  operationId?: string;
  queryKey: string[];
  params?: Record<string, string | number | boolean>;
  mode: 'bind' | 'server-tree';
}

export function validateUiNodeTree(root: UiNode): UiNodeDiagnostic[] {
  const diagnostics: UiNodeDiagnostic[] = [];
  const seenRegions = new Set<string>();
  let count = 0;

  const walk = (node: UiNode, depth: number) => {
    count += 1;
    if (count > MAX_UI_NODE_COUNT) {
      if (count === MAX_UI_NODE_COUNT + 1) {
        diagnostics.push({ rule: 'ui-node-max-count', message: `UiNode tree exceeds MAX_UI_NODE_COUNT (${MAX_UI_NODE_COUNT}).` });
      }
      return;
    }
    if (depth > MAX_UI_NODE_DEPTH) {
      diagnostics.push({ rule: 'ui-node-max-depth', message: `UiNode tree exceeds MAX_UI_NODE_DEPTH (${MAX_UI_NODE_DEPTH}).` });
      return;
    }

    if (node.t === 'region') {
      if (seenRegions.has(node.id)) {
        diagnostics.push({ rule: 'ui-node-unique-region', message: `Duplicate region id "${node.id}".` });
      }
      seenRegions.add(node.id);
      if (node.protocol === 'grpc-web' && (!node.service || !node.rpcMethod)) {
        diagnostics.push({
          rule: 'grpc-requires-service-method',
          message: `gRPC-Web region "${node.id}" must specify both "service" and "rpcMethod".`,
        });
      }
      if ((node.mode ?? 'bind') === 'bind' && !node.child) {
        diagnostics.push({ rule: 'region-bind-requires-child', message: `Bind region "${node.id}" must provide a child UiNode.` });
      }
      if (node.child) walk(node.child, depth + 1);
      return;
    }
    if (node.t === 'adaptive') {
      walk(node.compact, depth + 1);
      walk(node.wide, depth + 1);
      return;
    }
    if (node.t === 'unknown') {
      if (node.alt) walk(node.alt, depth + 1);
      return;
    }
    if ('children' in node && Array.isArray(node.children)) {
      for (const child of node.children) walk(child, depth + 1);
    }
  };

  walk(root, 1);
  return diagnostics;
}

export function collectUiRegions(root: UiNode): UiRegionSpec[] {
  const out: UiRegionSpec[] = [];
  const walk = (node: UiNode) => {
    if (node.t === 'region') {
      out.push({
        id: node.id,
        protocol: node.protocol ?? 'rest',
        endpoint: node.endpoint,
        service: node.service,
        rpcMethod: node.rpcMethod,
        operationId: node.operationId,
        queryKey: node.queryKey,
        params: node.params,
        mode: node.mode ?? 'bind',
      });
      if (node.child) walk(node.child);
      return;
    }
    if (node.t === 'adaptive') {
      walk(node.compact);
      walk(node.wide);
      return;
    }
    if (node.t === 'unknown' && node.alt) {
      walk(node.alt);
      return;
    }
    if ('children' in node && Array.isArray(node.children)) {
      for (const child of node.children) walk(child);
    }
  };
  walk(root);
  return out;
}

export type UiInfiniteFeedNode = Extract<UiNode, { t: 'infinite-feed' }>;

export function collectInfiniteFeeds(root: UiNode): UiInfiniteFeedNode[] {
  const out: UiInfiniteFeedNode[] = [];
  const walk = (node: UiNode) => {
    if (node.t === 'infinite-feed') { out.push(node); return; }
    if (node.t === 'region' && node.child) { walk(node.child); return; }
    if (node.t === 'adaptive') { walk(node.compact); walk(node.wide); return; }
    if (node.t === 'unknown' && node.alt) { walk(node.alt); return; }
    if ('children' in node && Array.isArray(node.children)) {
      for (const child of node.children) walk(child);
    }
  };
  walk(root);
  return out;
}

/** Lossless Navree-style structural downgrade for older clients (e.g. gauge -> progress, unknown -> alt). */
export function downgradeUiNode(node: UiNode, clientVocab: number): UiNode {
  if (node.t === 'unknown') {
    return node.alt ? downgradeUiNode(node.alt, clientVocab) : { t: 'alert', title: `Unsupported block: ${node.kind}`, tone: 'neutral' };
  }
  const since = UI_NODE_SINCE[node.t] ?? 1;
  if (since > clientVocab) {
    if (node.t === 'gauge') {
      return { t: 'progress', value: node.value, max: node.max ?? 100, label: node.label, tone: node.tone };
    }
    if (node.t === 'adaptive') {
      return downgradeUiNode(node.wide, clientVocab);
    }
    if (node.t === 'ribbon') {
      const firstBtns = node.tabs[0]?.groups.flatMap((g) => g.items).filter((i) => i.kind === 'button') ?? [];
      return {
        t: 'row',
        gap: 2,
        wrap: true,
        children:
          firstBtns.length > 0
            ? firstBtns.map((b) => ({ t: 'button', label: b.label, icon: b.icon, hierarchy: b.hierarchy, action: b.action }))
            : [{ t: 'text', value: 'Toolbar unavailable on older client', muted: true }],
      };
    }
    return { t: 'alert', title: `Requires UI protocol v${since}`, description: `Block "${node.t}" downgraded cleanly.`, tone: 'neutral' };
  }

  if (node.t === 'adaptive') {
    return { t: 'adaptive', compact: downgradeUiNode(node.compact, clientVocab), wide: downgradeUiNode(node.wide, clientVocab) };
  }
  if (node.t === 'region' && node.child) {
    return { ...node, child: downgradeUiNode(node.child, clientVocab) };
  }
  if ('children' in node && Array.isArray(node.children)) {
    return { ...node, children: node.children.map((c) => downgradeUiNode(c, clientVocab)) } as UiNode;
  }
  return node;
}

export interface BindingContext {
  state: Record<string, string | boolean | number>;
  data?: Record<string, unknown>;
}

export function resolveBindValue(ref: string, ctx: BindingContext): unknown {
  if (!ref.startsWith('$')) return ref;
  const [rootKey, ...rest] = ref.slice(1).split('.');
  let cur: unknown = rootKey === 'state' ? ctx.state : rootKey === 'data' ? ctx.data : undefined;
  for (const seg of rest) {
    if (cur && typeof cur === 'object' && seg in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[seg];
    } else {
      return undefined;
    }
  }
  return cur;
}

export function resolveTemplate(raw: string, ctx: BindingContext): string {
  if (raw.startsWith('$') && !raw.includes(' ')) {
    const val = resolveBindValue(raw, ctx);
    return val !== undefined && val !== null ? String(val) : '';
  }
  return raw.replace(/\{\{\s*(\$[a-zA-Z0-9_.]+)\s*\}\}/g, (_, expr: string) => {
    const val = resolveBindValue(expr, ctx);
    return val !== undefined && val !== null ? String(val) : '';
  });
}

export function resolveParamsBindings(
  params: Record<string, string | number | boolean> | undefined,
  ctx: BindingContext,
): Record<string, string | number | boolean> | undefined {
  if (!params) return undefined;
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === 'string' && v.startsWith('$')) {
      const resolved = resolveBindValue(v, ctx);
      if (typeof resolved === 'string' || typeof resolved === 'number' || typeof resolved === 'boolean') {
        out[k] = resolved;
      }
    } else {
      out[k] = v;
    }
  }
  return out;
}
