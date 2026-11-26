import { z } from 'zod';
import { LayoutNodeSchema, validateLayoutTree } from './layout-grammar';
import { TransportProtocolSchema, UiNodeSchema, validateUiNodeTree } from './ui-node-schema';

/**
 * L0 — UI Forge Declarative UI Spec Language (DSL) Schema v5 (Navree-Aligned Protocol Vocabulary)
 *
 * Includes explicit protocol versioning (`DSL_VOCAB_VERSION`, `WIDGET_VOCAB_SINCE`),
 * multi-protocol transport specs (REST / gRPC-Web / Navree API / Navree Native / SSE / WS),
 * universal recursive `ui-node` trees, and graceful downgrade compatibility.
 */

export const DSL_VOCAB_VERSION = 5 as const;

export const WIDGET_VOCAB_SINCE: Record<string, number> = {
  'kpi-grid': 1,
  'data-table': 1,
  form: 1,
  wizard: 1,
  chart: 1,
  'detail-card': 1,
  'custom-slot': 1,
  editor: 2,
  'rule-builder': 2,
  gallery: 2,
  kanban: 3,
  flow: 3,
  telemetry: 3,
  'ai-chat': 4,
  'geo-map': 4,
  'voice-console': 4,
  'org-chart': 4,
  'media-tools': 4,
  'ui-node': 5,
};

export const LoadingModeSchema = z.enum(['eager', 'lazy', 'onVisible', 'onInteract']);
export type LoadingMode = z.infer<typeof LoadingModeSchema>;

export const SkeletonVariantSchema = z.enum([
  'kpi-row',
  'table',
  'form',
  'chart',
  'detail',
  'card',
  'wizard',
  'editor',
  'rule-builder',
  'gallery',
  'kanban',
  'flow',
  'telemetry',
  'ai-chat',
  'geo-map',
  'voice-console',
  'org-chart',
  'media-tools',
  'ui-node',
]);
export type SkeletonVariant = z.infer<typeof SkeletonVariantSchema>;

export const ErrorPolicySchema = z.enum(['isolate', 'silent']);
export type ErrorPolicy = z.infer<typeof ErrorPolicySchema>;

export const ButtonHierarchySchema = z.enum(['primary', 'secondary', 'tertiary', 'destructive']);
export type ButtonHierarchy = z.infer<typeof ButtonHierarchySchema>;

export const DataSourceSpecSchema = z.object({
  protocol: TransportProtocolSchema.default('rest'),
  endpoint: z.string().min(1),
  service: z.string().optional(),
  rpcMethod: z.string().optional(),
  operationId: z.string().optional(),
  queryKey: z.array(z.string().min(1)).min(1),
  staleTimeMs: z.number().int().nonnegative().default(30_000),
  refetchIntervalMs: z.number().int().positive().optional(),
  pageSize: z.number().int().positive().optional(),
  params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});
export type DataSourceSpec = z.infer<typeof DataSourceSpecSchema>;

export const ActionSpecSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  hierarchy: ButtonHierarchySchema.default('secondary'),
  icon: z.string().optional(),
  kind: z.enum(['navigate', 'open-drawer', 'mutation', 'export', 'simulate-fault']),
  target: z.string().optional(),
  endpoint: z.string().optional(),
  method: z.enum(['POST', 'PATCH', 'DELETE']).optional(),
  permission: z.string().optional(),
  confirm: z
    .object({
      title: z.string().min(1),
      description: z.string().min(1),
      confirmLabel: z.string().default('Confirm'),
      typedMatchKey: z.string().optional(),
    })
    .optional(),
});
export type ActionSpec = z.infer<typeof ActionSpecSchema>;

export const OptionItemSchema = z.object({
  value: z.string(),
  label: z.string(),
  description: z.string().optional(),
  badge: z.string().optional(),
  disabled: z.boolean().optional(),
  disabledReason: z.string().optional(),
});
export type OptionItem = z.infer<typeof OptionItemSchema>;

export const FieldControlSchema = z.enum([
  'text',
  'email',
  'number',
  'password',
  'phone',
  'textarea',
  'rich-text',
  'radio',
  'checkbox',
  'checkbox-group',
  'switch',
  'combobox',
  'multi-combobox',
  'remote-combobox',
  'date',
  'date-picker',
  'date-range',
  'time-picker',
  'color',
  'otp',
  'slider',
  'tags',
  'file',
  'select',
]);
export type FieldControl = z.infer<typeof FieldControlSchema>;

export const ShowWhenSpecSchema = z.object({
  field: z.string().min(1),
  equals: z.union([z.string(), z.boolean(), z.array(z.string())]),
});
export type ShowWhenSpec = z.infer<typeof ShowWhenSpecSchema>;

export const FieldSpecSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  control: FieldControlSchema,
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  required: z.boolean().default(false),
  defaultValue: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]).optional(),
  options: z.array(OptionItemSchema).optional(),
  showWhen: ShowWhenSpecSchema.optional(),
  accept: z.string().optional(),
  uploadEndpoint: z.string().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().positive().optional(),
  otpLength: z.number().int().min(4).max(8).optional(),
  editorProfile: z.enum(['rich', 'document', 'email', 'landing']).optional(),
  remoteSource: z
    .object({
      endpoint: z.string().min(1),
      queryKey: z.string().min(1),
      pageSize: z.number().int().positive().default(10),
      searchPlaceholder: z.string().optional(),
      footerActionLabel: z.string().optional(),
    })
    .optional(),
  colSpan: z.union([z.literal(1), z.literal(2)]).default(1),
});
export type FieldSpec = z.infer<typeof FieldSpecSchema>;

export const FormSectionSpecSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  columns: z.union([z.literal(1), z.literal(2)]).default(2),
  fields: z.array(FieldSpecSchema).min(1),
});
export type FormSectionSpec = z.infer<typeof FormSectionSpecSchema>;

export const TableColumnSpecSchema = z.object({
  id: z.string().min(1),
  accessorKey: z.string().min(1),
  header: z.string().min(1),
  kind: z
    .enum(['text', 'user-text', 'badge', 'status', 'date-tz', 'number', 'percent', 'link', 'tags'])
    .default('text'),
  sortable: z.boolean().default(true),
  hideable: z.boolean().default(true),
  align: z.enum(['start', 'end']).default('start'),
  linkTemplate: z.string().optional(),
  ltr: z.boolean().optional(),
});
export type TableColumnSpec = z.infer<typeof TableColumnSpecSchema>;

export const TableFilterSpecSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  control: z.enum(['radio', 'checkbox-group', 'combobox', 'multi-combobox', 'remote-combobox', 'date-range']),
  options: z.array(OptionItemSchema).optional(),
  remoteSource: z
    .object({
      endpoint: z.string().min(1),
      queryKey: z.string().min(1),
      pageSize: z.number().int().positive().default(10),
    })
    .optional(),
});
export type TableFilterSpec = z.infer<typeof TableFilterSpecSchema>;

const WidgetBaseSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/, 'Widget id must be kebab-case'),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  slot: z.string().min(1).default('main'),
  tabId: z.string().optional(),
  colSpan: z.number().int().min(1).max(12).default(12),
  loading: LoadingModeSchema.default('lazy'),
  skeleton: SkeletonVariantSchema,
  errorPolicy: ErrorPolicySchema.default('isolate'),
  permission: z.string().optional(),
  allowFaultTest: z.boolean().default(true),
});

export const KpiGridWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('kpi-grid'),
  dataSource: DataSourceSpecSchema,
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(4),
  metrics: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(1),
        format: z.enum(['number', 'percent', 'score']).default('number'),
        deltaKey: z.string().optional(),
        tone: z.enum(['neutral', 'good', 'warn', 'danger']).default('neutral'),
      }),
    )
    .min(1),
});

export const DataTableWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('data-table'),
  dataSource: DataSourceSpecSchema,
  searchPlaceholder: z.string().default('Search records...'),
  selectable: z.boolean().default(true),
  syncUrlParams: z.boolean().default(true),
  enableSavedViews: z.boolean().default(true),
  enableColumnToggle: z.boolean().default(true),
  exportFilename: z.string().optional(),
  pageSize: z.number().int().positive().default(8),
  columns: z.array(TableColumnSpecSchema).min(1),
  filters: z.array(TableFilterSpecSchema).default([]),
  bulkActions: z.array(ActionSpecSchema).default([]),
  rowActions: z.array(ActionSpecSchema).default([]),
  emptyTitle: z.string().default('No matching records'),
  emptyDescription: z.string().default('Try adjusting your search or filter criteria.'),
});

export const FormWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('form'),
  submitLabel: z.string().default('Save'),
  cancelLabel: z.string().default('Cancel'),
  permission: z.string().optional(),
  initialDataSource: DataSourceSpecSchema.optional(),
  mutation: z.object({
    endpoint: z.string().min(1),
    method: z.enum(['POST', 'PATCH', 'PUT']).default('POST'),
    invalidateKeys: z.array(z.array(z.string())).default([]),
  }),
  sections: z.array(FormSectionSpecSchema).min(1),
});

export const WizardStepSpecSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  section: FormSectionSpecSchema,
});
export type WizardStepSpec = z.infer<typeof WizardStepSpecSchema>;

export const WizardWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('wizard'),
  submitLabel: z.string().default('Launch'),
  mutation: z.object({
    endpoint: z.string().min(1),
    method: z.enum(['POST', 'PATCH', 'PUT']).default('POST'),
    invalidateKeys: z.array(z.array(z.string())).default([]),
  }),
  steps: z.array(WizardStepSpecSchema).min(2),
});

export const ChartWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('chart'),
  dataSource: DataSourceSpecSchema,
  chartType: z.enum(['line', 'bar', 'area', 'donut', 'funnel']),
  heightPx: z.number().int().min(180).max(520).default(280),
  categoryKey: z.string().min(1),
  series: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(1),
        color: z.string().optional(),
      }),
    )
    .min(1),
});

export const DetailCardWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('detail-card'),
  dataSource: DataSourceSpecSchema,
  fields: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(1),
        kind: z.enum(['text', 'user-text', 'badge', 'date-tz', 'percent', 'code']).default('text'),
      }),
    )
    .min(1),
});

export const EditorWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('editor'),
  defaultProfile: z.enum(['rich', 'document', 'email', 'landing']).default('email'),
  initialContent: z.string().default('<p>Compose your template...</p>'),
  placeholder: z.string().default('Write your content here...'),
  allowSourceMode: z.boolean().default(true),
  allowPreview: z.boolean().default(true),
  allowProfileSwitch: z.boolean().default(true),
  submitLabel: z.string().default('Save Template'),
  dataSource: DataSourceSpecSchema.optional(),
  mutation: z
    .object({
      endpoint: z.string().min(1),
      method: z.enum(['POST', 'PATCH', 'PUT']).default('POST'),
      invalidateKeys: z.array(z.array(z.string())).default([]),
    })
    .optional(),
});

export const RuleBuilderFieldSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(['text', 'number', 'enum', 'date']),
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
});

export const RuleBuilderWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('rule-builder'),
  fields: z.array(RuleBuilderFieldSchema).min(1),
  submitLabel: z.string().default('Save Audience Rules'),
  mutation: z
    .object({
      endpoint: z.string().min(1),
      method: z.enum(['POST', 'PATCH', 'PUT']).default('POST'),
      invalidateKeys: z.array(z.array(z.string())).default([]),
    })
    .optional(),
});

export const GalleryWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('gallery'),
  dataSource: DataSourceSpecSchema,
  searchPlaceholder: z.string().default('Search library...'),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
  titleKey: z.string().default('title'),
  subtitleKey: z.string().default('category'),
  badgeKey: z.string().default('badge'),
  metaKey: z.string().default('risk'),
  previewHtmlKey: z.string().optional(),
});

export const KanbanWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('kanban'),
  dataSource: DataSourceSpecSchema,
  moveEndpoint: z.string().min(1),
});

export const FlowWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('flow'),
  nodes: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        kind: z.enum(['trigger', 'condition', 'action', 'delay']),
        subtitle: z.string().optional(),
        badge: z.string().optional(),
        x: z.number(),
        y: z.number(),
      }),
    )
    .min(1),
  edges: z.array(
    z.object({
      id: z.string().min(1),
      from: z.string().min(1),
      to: z.string().min(1),
      label: z.string().optional(),
    }),
  ),
});

export const TelemetryWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('telemetry'),
  dataSource: DataSourceSpecSchema,
});

export const AiChatWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('ai-chat'),
  streamEndpoint: z.string().min(1),
  quickPrompts: z.array(z.string()).default([]),
});

export const GeoMapWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('geo-map'),
  dataSource: DataSourceSpecSchema,
  metricLabel: z.string().default('Phish Clicks'),
});

export const VoiceConsoleWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('voice-console'),
  dataSource: DataSourceSpecSchema,
});

export const OrgChartWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('org-chart'),
  dataSource: DataSourceSpecSchema,
});

export const MediaToolsWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('media-tools'),
  defaultQrUrl: z.string().default('https://portal.ae.uiforge.dev/verify/q4-drill'),
  documentEndpoint: z.string().min(1),
  markdownSample: z.string().default('## Security Policy'),
});

export const UiNodeWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('ui-node'),
  initialState: z.record(z.string(), z.union([z.string(), z.boolean(), z.number()])).default({}),
  root: UiNodeSchema,
});

export const CustomSlotWidgetSpecSchema = WidgetBaseSchema.extend({
  type: z.literal('custom-slot'),
  registryKey: z.string().min(1),
  props: z.record(z.string(), z.unknown()).default({}),
});

export const WidgetSpecSchema = z.discriminatedUnion('type', [
  KpiGridWidgetSpecSchema,
  DataTableWidgetSpecSchema,
  FormWidgetSpecSchema,
  WizardWidgetSpecSchema,
  ChartWidgetSpecSchema,
  DetailCardWidgetSpecSchema,
  EditorWidgetSpecSchema,
  RuleBuilderWidgetSpecSchema,
  GalleryWidgetSpecSchema,
  KanbanWidgetSpecSchema,
  FlowWidgetSpecSchema,
  TelemetryWidgetSpecSchema,
  AiChatWidgetSpecSchema,
  GeoMapWidgetSpecSchema,
  VoiceConsoleWidgetSpecSchema,
  OrgChartWidgetSpecSchema,
  MediaToolsWidgetSpecSchema,
  UiNodeWidgetSpecSchema,
  CustomSlotWidgetSpecSchema,
]);
export type WidgetSpec = z.infer<typeof WidgetSpecSchema>;

export const DrawerSpecSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  title: z.string().min(1),
  description: z.string().optional(),
  width: z.enum(['md', 'lg', 'xl']).default('lg'),
  widget: FormWidgetSpecSchema,
});
export type DrawerSpec = z.infer<typeof DrawerSpecSchema>;

export const LayoutKindSchema = z.enum(['dashboard-grid', 'split-detail', 'single-column', 'tabbed', 'composed']);
export type LayoutKind = z.infer<typeof LayoutKindSchema>;

export const PageTabSpecSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  badge: z.string().optional(),
});
export type PageTabSpec = z.infer<typeof PageTabSpecSchema>;

export const PageSpecSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  vocabVersion: z.number().int().min(1).default(DSL_VOCAB_VERSION),
  route: z.string().startsWith('/'),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  breadcrumbs: z.array(z.object({ label: z.string(), to: z.string().optional() })).default([]),
  layout: LayoutKindSchema.default('dashboard-grid'),
  layoutTree: LayoutNodeSchema.optional(),
  tabs: z.array(PageTabSpecSchema).default([]),
  permission: z.string().optional(),
  headerActions: z.array(ActionSpecSchema).default([]),
  widgets: z.array(WidgetSpecSchema).min(1),
  drawers: z.array(DrawerSpecSchema).default([]),
});
export type PageSpec = z.infer<typeof PageSpecSchema>;

export const NavItemSpecSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  to: z.string().startsWith('/'),
  icon: z.string().min(1),
  badge: z.string().optional(),
  permission: z.string().optional(),
});

export const NavGroupSpecSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  items: z.array(NavItemSpecSchema).min(1),
});

export const AppSpecSchema = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
  defaultRoute: z.string().startsWith('/'),
  defaultLocale: z.enum(['en', 'ar', 'hi', 'fr']).default('en'),
  defaultTimeZone: z.string().default('Asia/Dubai'),
  workspaces: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        domain: z.string().min(1),
        timeZone: z.string().min(1),
      }),
    )
    .min(1),
  sidebar: z.array(NavGroupSpecSchema).min(1),
});
export type AppSpec = z.infer<typeof AppSpecSchema>;

export interface SemanticDiagnostic {
  level: 'error' | 'warning';
  pageId: string;
  widgetId?: string;
  field?: string;
  rule: string;
  message: string;
}

const ALLOWED_SLOTS_BY_LAYOUT: Record<LayoutKind, readonly string[]> = {
  'dashboard-grid': ['main'],
  'split-detail': ['aside', 'main'],
  'single-column': ['main'],
  tabbed: ['main'],
  composed: ['main'],
};

/** Navree-style vocabulary compatibility check for older clients. */
export function checkWidgetCompatibility(
  widget: WidgetSpec,
  clientVocabVersion: number,
): { supported: boolean; requiredVersion: number; fallbackKind?: 'custom-slot' } {
  const requiredVersion = WIDGET_VOCAB_SINCE[widget.type] ?? 1;
  if (requiredVersion <= clientVocabVersion) {
    return { supported: true, requiredVersion };
  }
  return { supported: false, requiredVersion, fallbackKind: 'custom-slot' };
}

export function validatePageSemantics(page: PageSpec): SemanticDiagnostic[] {
  const diagnostics: SemanticDiagnostic[] = [];
  const seenWidgetIds = new Set<string>();
  const validSlots = ALLOWED_SLOTS_BY_LAYOUT[page.layout];
  const validTabs = new Set(page.tabs.map((t) => t.id));

  if (page.layout === 'tabbed' && page.tabs.length < 2) {
    diagnostics.push({
      level: 'error',
      pageId: page.id,
      rule: 'tabbed-layout-requires-tabs',
      message: `Page "${page.id}" uses layout "tabbed" but declares fewer than 2 tabs.`,
    });
  }

  if (page.layout === 'composed') {
    if (!page.layoutTree) {
      diagnostics.push({
        level: 'error',
        pageId: page.id,
        rule: 'composed-layout-requires-tree',
        message: `Page "${page.id}" uses layout "composed" but does not declare a layoutTree.`,
      });
    } else {
      for (const d of validateLayoutTree(
        page.layoutTree,
        page.widgets.map((w) => w.id),
      )) {
        diagnostics.push({
          level: 'error',
          pageId: page.id,
          widgetId: d.widgetId,
          rule: d.rule,
          message: d.message,
        });
      }
    }
  }

  for (const widget of page.widgets) {
    if (seenWidgetIds.has(widget.id)) {
      diagnostics.push({
        level: 'error',
        pageId: page.id,
        widgetId: widget.id,
        rule: 'unique-widget-id',
        message: `Duplicate widget id "${widget.id}" in page "${page.id}".`,
      });
    }
    seenWidgetIds.add(widget.id);

    if (!validSlots.includes(widget.slot)) {
      diagnostics.push({
        level: 'error',
        pageId: page.id,
        widgetId: widget.id,
        rule: 'valid-layout-slot',
        message: `Widget "${widget.id}" targets slot "${widget.slot}", but layout "${page.layout}" only provides [${validSlots.join(', ')}].`,
      });
    }

    if (page.layout === 'tabbed' && (!widget.tabId || !validTabs.has(widget.tabId))) {
      diagnostics.push({
        level: 'error',
        pageId: page.id,
        widgetId: widget.id,
        rule: 'valid-tab-id',
        message: `Widget "${widget.id}" on tabbed page "${page.id}" must reference a valid tabId.`,
      });
    }

    if (widget.type === 'ui-node') {
      for (const d of validateUiNodeTree(widget.root)) {
        diagnostics.push({ level: 'error', pageId: page.id, widgetId: widget.id, rule: d.rule, message: d.message });
      }
    } else if (widget.type === 'form') {
      validateFormFields(page.id, widget.id, widget.sections, diagnostics);
    } else if (widget.type === 'wizard') {
      validateFormFields(
        page.id,
        widget.id,
        widget.steps.map((s) => s.section),
        diagnostics,
      );
    } else if (widget.type === 'data-table') {
      for (const filter of widget.filters) {
        if (filter.control === 'remote-combobox' && !filter.remoteSource) {
          diagnostics.push({
            level: 'error',
            pageId: page.id,
            widgetId: widget.id,
            field: filter.id,
            rule: 'remote-combobox-requires-source',
            message: `Table filter "${filter.id}" uses remote-combobox without remoteSource.`,
          });
        }
        if (filter.control === 'multi-combobox' && (!filter.options || filter.options.length === 0)) {
          diagnostics.push({
            level: 'error',
            pageId: page.id,
            widgetId: widget.id,
            field: filter.id,
            rule: 'options-required',
            message: `Table filter "${filter.id}" (multi-combobox) requires options.`,
          });
        }
      }
    }
  }

  for (const drawer of page.drawers) {
    validateFormFields(page.id, drawer.widget.id, drawer.widget.sections, diagnostics);
  }

  const drawerIds = new Set(page.drawers.map((d) => d.id));
  for (const action of page.headerActions) {
    if (action.kind === 'open-drawer' && (!action.target || !drawerIds.has(action.target))) {
      diagnostics.push({
        level: 'error',
        pageId: page.id,
        rule: 'valid-drawer-target',
        message: `Header action "${action.id}" opens drawer "${action.target ?? ''}", which is not declared on page "${page.id}".`,
      });
    }
  }

  return diagnostics;
}

function validateFormFields(
  pageId: string,
  widgetId: string,
  sections: FormSectionSpec[],
  diagnostics: SemanticDiagnostic[],
): void {
  for (const section of sections) {
    for (const field of section.fields) {
      if (field.control === 'select') {
        if (field.remoteSource) {
          diagnostics.push({
            level: 'error',
            pageId,
            widgetId,
            field: field.name,
            rule: 'no-remote-select',
            message: `Field "${field.name}" uses plain <select> for a remote source. Use "remote-combobox" instead.`,
          });
        } else if ((field.options?.length ?? 0) > 5) {
          diagnostics.push({
            level: 'error',
            pageId,
            widgetId,
            field: field.name,
            rule: 'no-large-select',
            message: `Field "${field.name}" has ${field.options?.length ?? 0} options in a plain <select>. Use "combobox" (>5 static) or "remote-combobox" (growing list).`,
          });
        } else if ((field.options?.length ?? 0) <= 4) {
          diagnostics.push({
            level: 'warning',
            pageId,
            widgetId,
            field: field.name,
            rule: 'prefer-radio-for-few-options',
            message: `Field "${field.name}" has ${field.options?.length ?? 0} options; prefer "radio".`,
          });
        }
      }

      if (field.control === 'remote-combobox' && !field.remoteSource) {
        diagnostics.push({
          level: 'error',
          pageId,
          widgetId,
          field: field.name,
          rule: 'remote-combobox-requires-source',
          message: `Field "${field.name}" uses remote-combobox without remoteSource.`,
        });
      }

      if (
        (field.control === 'radio' ||
          field.control === 'checkbox-group' ||
          field.control === 'combobox' ||
          field.control === 'multi-combobox') &&
        (!field.options || field.options.length === 0)
      ) {
        diagnostics.push({
          level: 'error',
          pageId,
          widgetId,
          field: field.name,
          rule: 'options-required',
          message: `Field "${field.name}" (${field.control}) must provide at least one option.`,
        });
      }

      if (field.control === 'slider' && field.min !== undefined && field.max !== undefined && field.min >= field.max) {
        diagnostics.push({
          level: 'error',
          pageId,
          widgetId,
          field: field.name,
          rule: 'valid-slider-bounds',
          message: `Slider field "${field.name}" requires min (${field.min}) < max (${field.max}).`,
        });
      }
    }
  }
}
