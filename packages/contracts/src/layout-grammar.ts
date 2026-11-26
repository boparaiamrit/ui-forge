import { z } from 'zod';

/**
 * L0 — Navree-Aligned Composable Layout Grammar
 *
 * Lets ANY page compose arbitrary layouts from pure 4px-grid primitives:
 *   Stack, Row, Grid (cols | fit | ratio), Container, Section, SplitPane, Tabs, Widget.
 * All gaps, spans, ratios, and auto-fit steps snap to closed attribute scales so
 * the CSS token stylesheet renders every layout with zero inline style hacks.
 */

export const MAX_LAYOUT_DEPTH = 12 as const;

export const LAYOUT_GAP_STEPS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16] as const;
export type LayoutGap = (typeof LAYOUT_GAP_STEPS)[number];

export const LAYOUT_FIT_STEPS = [8, 10, 12, 14, 16, 20, 24] as const;
export type LayoutFitRem = (typeof LAYOUT_FIT_STEPS)[number];

export type LayoutAlign = 'start' | 'center' | 'end' | 'stretch';
export type LayoutJustify = 'start' | 'center' | 'end' | 'between';
export type ContainerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

/** Snaps any numeric gap to the nearest 4px-unit Navree step (0..16). */
export function snapGap(gap: number | undefined): string {
  const n = gap ?? 4;
  if (n <= 0) return '0';
  if (n <= 6) return String(Math.round(n));
  if (n <= 8) return '8';
  if (n <= 10) return '10';
  if (n <= 12) return '12';
  return '16';
}

/** Snaps an auto-fit min width (rem) to the closed Navree step table. */
export function snapFitRem(minRem: number): string {
  let best: number = LAYOUT_FIT_STEPS[0];
  let bestDiff = Math.abs(minRem - best);
  for (const step of LAYOUT_FIT_STEPS) {
    const diff = Math.abs(minRem - step);
    if (diff < bestDiff) {
      best = step;
      bestDiff = diff;
    }
  }
  return String(best);
}

/** Clamps a grid column count or span to 1..12 (or 'full'). */
export function snapSpan(span: number | 'full' | undefined): string | undefined {
  if (span === undefined) return undefined;
  if (span === 'full') return 'full';
  return String(Math.max(1, Math.min(12, Math.round(span))));
}

/** Normalizes a Navree Grid::ratio parts tuple (2..4 columns, each clamped 1..12). */
export function normalizeGridRatio(parts: readonly number[]): number[] {
  return parts.slice(0, 4).map((p) => Math.max(1, Math.min(12, Math.round(p))));
}

const AlignSchema = z.enum(['start', 'center', 'end', 'stretch']);
const JustifySchema = z.enum(['start', 'center', 'end', 'between']);
const SpanSchema = z.union([z.number().int().min(1).max(12), z.literal('full')]);

export interface StackLayoutNode {
  type: 'stack';
  gap?: number;
  align?: LayoutAlign;
  span?: number | 'full';
  children: LayoutNode[];
}

export interface RowLayoutNode {
  type: 'row';
  gap?: number;
  align?: LayoutAlign;
  justify?: LayoutJustify;
  wrap?: boolean;
  scrollOnPhones?: boolean;
  span?: number | 'full';
  children: LayoutNode[];
}

export interface GridLayoutNode {
  type: 'grid';
  cols?: number;
  fit?: number;
  ratio?: number[];
  gap?: number;
  span?: number | 'full';
  children: LayoutNode[];
}

export interface ContainerLayoutNode {
  type: 'container';
  size?: ContainerSize;
  span?: number | 'full';
  children: LayoutNode[];
}

export interface SectionLayoutNode {
  type: 'section';
  title?: string;
  description?: string;
  bordered?: boolean;
  collapsible?: boolean;
  defaultOpen?: boolean;
  gap?: number;
  span?: number | 'full';
  children: LayoutNode[];
}

export interface SplitLayoutNode {
  type: 'split';
  id: string;
  direction?: 'horizontal' | 'vertical';
  initialPercent?: number;
  minPercent?: number;
  maxPercent?: number;
  collapsible?: boolean;
  span?: number | 'full';
  primaryLabel?: string;
  secondaryLabel?: string;
  primary: LayoutNode;
  secondary: LayoutNode;
}

export interface TabsLayoutNode {
  type: 'tabs';
  id: string;
  span?: number | 'full';
  tabs: {
    id: string;
    label: string;
    badge?: string;
    child: LayoutNode;
  }[];
}

export interface WidgetLayoutNode {
  type: 'widget';
  widgetId: string;
  span?: number | 'full';
}

export type LayoutNode =
  | StackLayoutNode
  | RowLayoutNode
  | GridLayoutNode
  | ContainerLayoutNode
  | SectionLayoutNode
  | SplitLayoutNode
  | TabsLayoutNode
  | WidgetLayoutNode;

export const LayoutNodeSchema: z.ZodType<LayoutNode> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.object({
      type: z.literal('stack'),
      gap: z.number().int().min(0).max(16).optional(),
      align: AlignSchema.optional(),
      span: SpanSchema.optional(),
      children: z.array(LayoutNodeSchema).min(1),
    }),
    z.object({
      type: z.literal('row'),
      gap: z.number().int().min(0).max(16).optional(),
      align: AlignSchema.optional(),
      justify: JustifySchema.optional(),
      wrap: z.boolean().optional(),
      scrollOnPhones: z.boolean().optional(),
      span: SpanSchema.optional(),
      children: z.array(LayoutNodeSchema).min(1),
    }),
    z.object({
      type: z.literal('grid'),
      cols: z.number().int().min(1).max(12).optional(),
      fit: z.number().int().min(8).max(24).optional(),
      ratio: z.array(z.number().int().min(1).max(12)).min(2).max(4).optional(),
      gap: z.number().int().min(0).max(16).optional(),
      span: SpanSchema.optional(),
      children: z.array(LayoutNodeSchema).min(1),
    }),
    z.object({
      type: z.literal('container'),
      size: z.enum(['sm', 'md', 'lg', 'xl', 'full']).optional(),
      span: SpanSchema.optional(),
      children: z.array(LayoutNodeSchema).min(1),
    }),
    z.object({
      type: z.literal('section'),
      title: z.string().optional(),
      description: z.string().optional(),
      bordered: z.boolean().optional(),
      collapsible: z.boolean().optional(),
      defaultOpen: z.boolean().optional(),
      gap: z.number().int().min(0).max(16).optional(),
      span: SpanSchema.optional(),
      children: z.array(LayoutNodeSchema).min(1),
    }),
    z.object({
      type: z.literal('split'),
      id: z.string().min(1),
      direction: z.enum(['horizontal', 'vertical']).optional(),
      initialPercent: z.number().min(15).max(85).optional(),
      minPercent: z.number().min(10).max(60).optional(),
      maxPercent: z.number().min(40).max(90).optional(),
      collapsible: z.boolean().optional(),
      span: SpanSchema.optional(),
      primaryLabel: z.string().optional(),
      secondaryLabel: z.string().optional(),
      primary: LayoutNodeSchema,
      secondary: LayoutNodeSchema,
    }),
    z.object({
      type: z.literal('tabs'),
      id: z.string().min(1),
      span: SpanSchema.optional(),
      tabs: z
        .array(
          z.object({
            id: z.string().min(1),
            label: z.string().min(1),
            badge: z.string().optional(),
            child: LayoutNodeSchema,
          }),
        )
        .min(2),
    }),
    z.object({
      type: z.literal('widget'),
      widgetId: z.string().min(1),
      span: SpanSchema.optional(),
    }),
  ]),
);

export interface LayoutTreeDiagnostic {
  rule: string;
  message: string;
  widgetId?: string;
}

/** Validates depth, grid modes, widget references, and orphan widgets in a layoutTree. */
export function validateLayoutTree(
  tree: LayoutNode,
  declaredWidgetIds: readonly string[],
): LayoutTreeDiagnostic[] {
  const diagnostics: LayoutTreeDiagnostic[] = [];
  const declared = new Set(declaredWidgetIds);
  const referenced = new Set<string>();

  const walk = (node: LayoutNode, depth: number) => {
    if (depth > MAX_LAYOUT_DEPTH) {
      diagnostics.push({
        rule: 'layout-max-depth',
        message: `Layout tree exceeds maximum depth (${MAX_LAYOUT_DEPTH}).`,
      });
      return;
    }

    if (node.type === 'widget') {
      if (!declared.has(node.widgetId)) {
        diagnostics.push({
          rule: 'layout-unknown-widget',
          widgetId: node.widgetId,
          message: `Layout node references widget "${node.widgetId}", which is not declared in page.widgets.`,
        });
      }
      if (referenced.has(node.widgetId)) {
        diagnostics.push({
          rule: 'layout-duplicate-widget-mount',
          widgetId: node.widgetId,
          message: `Widget "${node.widgetId}" is mounted more than once in layoutTree.`,
        });
      }
      referenced.add(node.widgetId);
      return;
    }

    if (node.type === 'grid') {
      const modeCount = [node.cols !== undefined, node.fit !== undefined, node.ratio !== undefined].filter(Boolean).length;
      if (modeCount > 1) {
        diagnostics.push({
          rule: 'grid-single-mode',
          message: 'Grid node must declare at most one of "cols", "fit", or "ratio".',
        });
      }
    }

    if (node.type === 'split') {
      walk(node.primary, depth + 1);
      walk(node.secondary, depth + 1);
      return;
    }

    if (node.type === 'tabs') {
      for (const tab of node.tabs) walk(tab.child, depth + 1);
      return;
    }

    for (const child of node.children) walk(child, depth + 1);
  };

  walk(tree, 1);

  for (const wid of declaredWidgetIds) {
    if (!referenced.has(wid)) {
      diagnostics.push({
        rule: 'layout-orphaned-widget',
        widgetId: wid,
        message: `Widget "${wid}" is declared in page.widgets but never placed in layoutTree.`,
      });
    }
  }

  return diagnostics;
}
