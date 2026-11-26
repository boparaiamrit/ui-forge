/**
 * L0 — Authoritative Zero-Third-Party Building-Block Architecture & Dependency Matrix (v3)
 *
 * ZERO third-party UI libraries (@base-ui, reka-ui, echarts, lucide-*, @tanstack/*-table,
 * react-error-boundary). Every single atom, molecule, compound, chart, icon, flag, sortable board,
 * flow graph, and layout primitive is our own pure code across React 19 & Vue 3.5.
 */

export type ArchitectureLayer = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6';

export interface LayerDependencyRule {
  layer: ArchitectureLayer;
  name: string;
  folder: string;
  allowedLayers: readonly ArchitectureLayer[];
  allowSiblingImports: boolean;
  allowDataFetching: boolean;
  maxLinesPerFile: number;
  purpose: string;
}

export const DEPENDENCY_MATRIX: readonly LayerDependencyRule[] = [
  {
    layer: 'L0',
    name: 'Foundation & Contracts',
    folder: 'packages/contracts',
    allowedLayers: [],
    allowSiblingImports: true,
    allowDataFetching: true,
    maxLinesPerFile: 520,
    purpose: 'Zero-UI semantic tokens, theme engine, wall-clock dates, inline SVG icon & flag registries, pure SVG chart engine, sortable & flow engines, table engine, filter-tree AST, layout grammar, versioned DSL v3, i18n, transport.',
  },
  {
    layer: 'L1',
    name: 'Atoms',
    folder: 'l1-atoms',
    allowedLayers: ['L0'],
    allowSiblingImports: false,
    allowDataFetching: false,
    maxLinesPerFile: 160,
    purpose: '21 indivisible zero-dependency accessible primitives (Button, Input, Textarea, Checkbox, Radio, Switch, Badge, Skeleton, CardSurface, Label, Separator, UserText, Avatar, ProgressBar, HtmlPreviewFrame, CalendarGrid, Icon, Flag, Sparkline, Meter, Kbd).',
  },
  {
    layer: 'L2',
    name: 'Molecules',
    folder: 'l2-molecules',
    allowedLayers: ['L0', 'L1'],
    allowSiblingImports: false,
    allowDataFetching: false,
    maxLinesPerFile: 260,
    purpose: '32 focused zero-dependency controls (RichTextEditor [own NodeEditor], PhoneInput, ContextMenu, Gauge, Timeline, CalendarHeatmap, DatePicker, DateRangePicker, TimePicker, ColorPicker, PasswordInput, InputOtp, Slider, SearchableMultiSelect, Tooltip, DropdownMenu, ModalDialog, Accordion, FormField, Combobox, RemoteCombobox, RadioGroupField, CheckboxGroupField, SearchInput, StatTile, EmptyState, ErrorCard, ActionBar, TagInput, FileUpload, TypedConfirmDialog, ToastHost).',
  },
  {
    layer: 'L3',
    name: 'Compounds',
    folder: 'l3-compounds',
    allowedLayers: ['L0', 'L1', 'L2'],
    allowSiblingImports: false,
    allowDataFetching: false,
    maxLinesPerFile: 320,
    purpose: '16 pure presentation modules (ChartCanvas [own pure SVG], SortableBoard [own DnD+keys], FlowCanvas [own SVG DAG], HtmlStudioCanvas, FilterRuleBuilder, CommandPalette, ThemeCustomizer, TableToolbar, TableFilterBar, TableBody, TablePagination, TableBulkBar, FormSection, SidebarRail, PageHeader, DrawerShell).',
  },
  {
    layer: 'L4',
    name: 'Widgets (Components)',
    folder: 'l4-widgets',
    allowedLayers: ['L0', 'L1', 'L2', 'L3'],
    allowSiblingImports: false,
    allowDataFetching: true,
    maxLinesPerFile: 350,
    purpose: '14 fault-isolated, lazy-loadable domain units bound to TanStack Query (WidgetBoundary [own native ErrorBoundary], KpiGridWidget, DataTableWidget, FormWidget, WizardWidget, ChartWidget, DetailCardWidget, EditorWidget, RuleBuilderWidget, GalleryWidget, KanbanWidget, FlowWidget, TelemetryWidget, CustomSlotWidget).',
  },
  {
    layer: 'L5',
    name: 'Layouts',
    folder: 'l5-layouts',
    allowedLayers: ['L0', 'L1', 'L2', 'L3'],
    allowSiblingImports: false,
    allowDataFetching: false,
    maxLinesPerFile: 260,
    purpose: '11 Navree composable layout primitives & shells (Stack, Row, Grid [cols/fit/ratio], Container, Section, SplitPane, AppShellLayout, DashboardGridLayout, SplitDetailLayout, SingleColumnLayout, TabbedLayout).',
  },
  {
    layer: 'L6',
    name: 'Page Specs (YAML/JSON)',
    folder: 'specs',
    allowedLayers: ['L0', 'L4', 'L5'],
    allowSiblingImports: false,
    allowDataFetching: false,
    maxLinesPerFile: 480,
    purpose: 'Declarative YAML/JSON UI specs with recursive layoutTree compiled into React 19 & Vue 3.5 lazy bundles.',
  },
] as const;

export interface BlockContract {
  id: string;
  layer: Exclude<ArchitectureLayer, 'L0' | 'L6'>;
  headlessBase: { react: string; vue: string };
  requiredProps: readonly string[];
  optionalProps: readonly string[];
  events: readonly string[];
  slots: readonly string[];
  faultIsolated: boolean;
  lazyCapable: boolean;
}

const b = (
  id: string,
  layer: BlockContract['layer'],
  base: string,
  requiredProps: readonly string[] = [],
  optionalProps: readonly string[] = [],
  events: readonly string[] = [],
  slots: readonly string[] = [],
  lazyCapable = layer === 'L4',
): BlockContract => ({
  id,
  layer,
  headlessBase: { react: base, vue: base },
  requiredProps,
  optionalProps,
  events,
  slots,
  faultIsolated: layer === 'L4',
  lazyCapable,
});

export const COMPONENT_CONTRACTS: readonly BlockContract[] = [
  // L1 ATOMS (21 — 100% zero third-party deps)
  b('Button', 'L1', 'native <button> + tokens', [], ['hierarchy', 'size', 'disabled', 'loading', 'type', 'ariaLabel'], ['click'], ['default']),
  b('Input', 'L1', 'native <input> + tokens', ['value'], ['type', 'placeholder', 'disabled', 'invalid', 'id', 'ariaLabel', 'dir'], ['change', 'blur']),
  b('Textarea', 'L1', 'native <textarea> + tokens', ['value'], ['rows', 'placeholder', 'disabled', 'invalid', 'id', 'mono'], ['change', 'blur']),
  b('Checkbox', 'L1', 'native role=checkbox + L0 Icon', ['checked'], ['indeterminate', 'disabled', 'id', 'ariaLabel'], ['checkedChange']),
  b('Radio', 'L1', 'native role=radio + tokens', ['value', 'checked'], ['disabled', 'name', 'id'], ['select']),
  b('Switch', 'L1', 'native role=switch + tokens', ['checked'], ['disabled', 'id', 'ariaLabel'], ['checkedChange']),
  b('Badge', 'L1', 'span + semantic tokens', [], ['tone', 'size'], [], ['default']),
  b('Skeleton', 'L1', 'div.hf-skeleton', [], ['variant', 'height', 'width']),
  b('CardSurface', 'L1', 'section + tokens', [], ['padded', 'elevated'], [], ['default']),
  b('Label', 'L1', 'native <label>', [], ['htmlFor', 'required'], [], ['default']),
  b('Separator', 'L1', 'native role=separator + tokens', [], ['orientation']),
  b('UserText', 'L1', 'native <bdi dir=auto>', ['text'], ['className']),
  b('Avatar', 'L1', 'img + initials fallback', ['name'], ['src', 'size', 'tone']),
  b('ProgressBar', 'L1', 'native role=progressbar', ['value'], ['max', 'label', 'tone', 'showValue']),
  b('HtmlPreviewFrame', 'L1', 'sandboxed <iframe sandbox="" srcDoc>', ['html'], ['title', 'heightPx', 'viewport']),
  b('CalendarGrid', 'L1', 'L0 buildMonthGrid 6x7 matrix', ['year', 'month'], ['selectedIso', 'rangeFrom', 'rangeTo', 'todayIso', 'minIso', 'maxIso', 'locale'], ['selectDate', 'monthChange']),
  b('Icon', 'L1', 'L0 inline SVG path registry (zero icon lib)', ['name'], ['size', 'className', 'label']),
  b('Flag', 'L1', 'L0 inline SVG country flag (Navree flag.rs)', ['code'], ['shape', 'size', 'decorative', 'label']),
  b('Sparkline', 'L1', 'L0 pure SVG micro-trendline', ['values'], ['width', 'height', 'tone', 'label']),
  b('Meter', 'L1', 'Navree segmented proportional bar', ['segments'], ['showLegend']),
  b('Kbd', 'L1', 'native <kbd> shortcut badge', ['keys'], []),
  b('QrCode', 'L1', 'L0 ISO/IEC 18004 Reed-Solomon inline SVG QR matrix', ['value'], ['sizePx', 'label']),

  // L2 MOLECULES (32 — 100% zero third-party UI libs)
  b('FormField', 'L2', 'L1 Label + slot', ['id', 'label'], ['required', 'helpText', 'error'], [], ['default']),
  b('Combobox', 'L2', 'native popover + keyboard/search listbox', ['value', 'options'], ['placeholder', 'searchPlaceholder', 'emptyMessage', 'disabled', 'ariaLabel', 'clearable'], ['change']),
  b('SearchableMultiSelect', 'L2', 'native popover + L1 Checkbox/Badge', ['values', 'options'], ['placeholder', 'searchPlaceholder', 'disabled', 'ariaLabel', 'id'], ['change']),
  b('RemoteCombobox', 'L2', 'native popover + AbortSignal server pager', ['value', 'fetchPage'], ['placeholder', 'searchPlaceholder', 'pageSize', 'debounceMs', 'clearable', 'ariaLabel', 'resolveOption'], ['change']),
  b('RadioGroupField', 'L2', 'L1 Radio + radiogroup ARIA', ['name', 'value', 'options'], ['orientation', 'disabled'], ['change']),
  b('CheckboxGroupField', 'L2', 'L1 Checkbox list', ['values', 'options'], ['disabled'], ['change']),
  b('SearchInput', 'L2', 'L1 Input + L1 Icon + clear Button', ['value'], ['placeholder', 'debounceMs'], ['change']),
  b('StatTile', 'L2', 'L1 CardSurface + Badge', ['label', 'value'], ['delta', 'tone']),
  b('EmptyState', 'L2', 'L1 CardSurface + Button', ['title'], ['description', 'actionLabel'], ['action']),
  b('ErrorCard', 'L2', 'L1 CardSurface + Button', ['title', 'message'], ['widgetId', 'retryLabel', 'showRetry'], ['retry']),
  b('ActionBar', 'L2', 'L1 Button hierarchy + RBAC guard', ['actions'], ['compact', 'role'], ['trigger']),
  b('TagInput', 'L2', 'L1 Input + Badge chips', ['values'], ['placeholder', 'disabled', 'id'], ['change']),
  b('FileUpload', 'L2', 'multipart FormData dropzone + L1 Button', ['value', 'onUpload'], ['accept', 'disabled', 'id'], ['change']),
  b('RichTextEditor', 'L2', 'own vendored NodeEditor + OWASP profiles', ['value'], ['profile', 'placeholder', 'dark', 'dir', 'heightPx', 'id'], ['change'], [], true),
  b('DatePicker', 'L2', 'native popover + L1 CalendarGrid', ['value'], ['placeholder', 'timeZone', 'locale', 'disabled', 'id'], ['change']),
  b('DateRangePicker', 'L2', 'native popover + L1 CalendarGrid + Presets', ['value'], ['label', 'placeholder', 'timeZone', 'locale', 'disabled', 'id'], ['change']),
  b('TimePicker', 'L2', 'native popover + L0 normalizeTime24', ['value'], ['placeholder', 'disabled', 'id'], ['change']),
  b('ColorPicker', 'L2', 'native popover + L0 WCAG contrast', ['value'], ['swatches', 'disabled', 'id'], ['change']),
  b('PasswordInput', 'L2', 'L1 Input + reveal + L1 ProgressBar', ['value'], ['placeholder', 'showStrength', 'disabled', 'invalid', 'id'], ['change']),
  b('InputOtp', 'L2', 'segmented digit cells + L0 digit folding', ['value'], ['length', 'disabled', 'id'], ['change']),
  b('Slider', 'L2', 'native range input + styled track + L1 Badge', ['value'], ['min', 'max', 'step', 'unit', 'disabled', 'id'], ['change']),
  b('Tooltip', 'L2', 'native hover/focus role=tooltip popup', ['content'], ['side'], [], ['default']),
  b('DropdownMenu', 'L2', 'native role=menu popup + Escape/outside close', ['items'], ['triggerLabel', 'ariaLabel', 'align'], ['select']),
  b('ContextMenu', 'L2', 'native right-click contextmenu popup', ['items'], ['ariaLabel'], ['select'], ['default']),
  b('ModalDialog', 'L2', 'native role=dialog + backdrop + Escape', ['open', 'title'], ['description', 'width'], ['close'], ['default', 'footer']),
  b('Accordion', 'L2', 'native aria-expanded collapsible sections', ['items'], ['defaultOpenId'], [], []),
  b('TypedConfirmDialog', 'L2', 'native role=dialog + typed guard', ['open', 'title', 'description'], ['typedMatch', 'confirmLabel', 'loading'], ['confirm', 'cancel']),
  b('ToastHost', 'L2', 'L0 toast pubsub + L1 CardSurface', [], [], [], []),
  b('PhoneInput', 'L2', 'L1 Flag + country dial selector + E.164', ['value'], ['placeholder', 'disabled', 'id'], ['change']),
  b('Gauge', 'L2', 'L0 pure SVG semi-circular radial gauge', ['value'], ['min', 'max', 'label', 'unit', 'tone']),
  b('Timeline', 'L2', 'Navree chronological event timeline', ['events'], []),
  b('CalendarHeatmap', 'L2', 'L0 pure SVG 5-level activity heatmap', ['cells'], ['title']),
  b('MarkdownView', 'L2', 'L0 safe GFM Markdown AST renderer (zero raw HTML)', ['content'], ['className']),
  b('AudioWaveform', 'L2', 'L0 pure inline SVG voice audio level bars', ['active'], ['muted', 'phase', 'label']),
  b('DocumentViewer', 'L2', 'paginated print-ready policy/certificate viewer + L1 HtmlPreviewFrame', ['title', 'pages'], ['subtitle'], ['download']),
  b('ImageCropDialog', 'L2', 'L2-free native modal + L0 crop-engine + HTML5 Canvas PNG export', ['open', 'imageUrl'], ['title', 'circular'], ['close', 'confirm']),
  b('ToggleGroup', 'L2', 'WAI-ARIA segmented toggle control + L1 Icon', ['value', 'options'], ['ariaLabel', 'disabled'], ['change']),
  b('Alert', 'L2', 'Semantic status alert banner + L1 Icon/Button + hf-animate-in', ['title'], ['description', 'tone', 'dismissible'], ['dismiss']),
  b('Popover', 'L2', 'Portaled L0 computeFloatingPosition popover + hf-animate-scale-in + Escape/focus-return', ['triggerLabel'], ['title', 'align', 'ariaLabel'], [], ['default']),
  b('HoverCard', 'L2', 'Portaled L0 computeFloatingPosition hover/focus preview card + hf-animate-scale-in', ['triggerLabel'], ['title', 'subtitle', 'align'], [], ['default']),
  b('DropZone', 'L2', 'Animated multi-file drag-and-drop upload zone + L0 uploadMultipartFile + MIME/size guard', ['endpoint', 'workspaceId'], ['accept', 'maxFiles', 'maxSizeMb', 'label', 'hint', 'disabled'], ['uploaded']),
  b('InfiniteScroll', 'L2', 'Custom scroll-area + IntersectionObserver keyset cursor pager + Load More fallback', ['hasMore', 'loading'], ['minHeightPx', 'maxHeightPx', 'loadMoreLabel', 'endLabel'], ['loadMore'], ['default']),

  // L3 COMPOUNDS (16 — 100% zero third-party UI/chart/table libs)
  b('TableToolbar', 'L3', 'L2 SearchInput + L1 Button + native popovers', ['search', 'totalCount'], ['searchPlaceholder', 'hasActiveFilters'], ['searchChange', 'resetFilters', 'refresh'], ['filters', 'actions']),
  b('TableFilterBar', 'L3', 'L2 Combobox / MultiSelect / RemoteCombobox / DateRangePicker / Radio / Checkbox', ['filters', 'values', 'resolveRemote'], ['timeZone', 'locale'], ['filterChange']),
  b('TableBody', 'L3', 'L0 table-engine + L2 DropdownMenu (zero tanstack-table)', ['rows', 'columns', 'timeZone'], ['selectable', 'selectedIds', 'sortBy', 'sortDir', 'rowActions'], ['sortChange', 'toggleRow', 'toggleAll', 'rowAction', 'navigate']),
  b('TablePagination', 'L3', 'L1 Button + L1 Icon', ['page', 'pageSize', 'total'], [], ['pageChange']),
  b('TableBulkBar', 'L3', 'L2 ActionBar + L1 Badge', ['selectedCount', 'actions'], ['role'], ['action', 'clear']),
  b('FormSection', 'L3', 'L2 FormField + 19-control dispatcher', ['section', 'values', 'errors', 'resolveRemote'], ['timeZone', 'locale', 'dark'], ['fieldChange']),
  b('ChartCanvas', 'L3', 'L0 pure SVG chart engine (Line/Area/Bar/Donut/Funnel + crosshair + table toggle)', ['chartType', 'data', 'categoryKey', 'series', 'heightPx'], ['theme'], [], [], true),
  b('SortableBoard', 'L3', 'L0 sortable-engine + HTML5 DnD + keyboard moves + WIP limits', ['columns'], ['disabled'], ['moveItem']),
  b('FlowCanvas', 'L3', 'L0 flow-engine pure SVG bezier DAG + draggable nodes', ['nodes', 'edges'], [], ['nodeSelect', 'nodeMove']),
  b('HtmlStudioCanvas', 'L3', 'L2 RichTextEditor (NodeEditor) + L1 Textarea + L1 HtmlPreviewFrame', ['value', 'profile'], ['dark', 'dir', 'placeholder', 'allowSourceMode', 'allowPreview', 'allowProfileSwitch'], ['change', 'profileChange'], [], true),
  b('FilterRuleBuilder', 'L3', 'L0 filter-tree + L2 Combobox + L2 DatePicker + L1 Input', ['tree', 'fields'], ['maxDepth'], ['change']),
  b('CommandPalette', 'L3', 'L2 ModalDialog + Ctrl+K + L1 Kbd', ['open', 'commands'], [], ['close', 'execute']),
  b('ThemeCustomizer', 'L3', 'L2 ModalDialog + L2 ColorPicker + L2 RadioGroupField + L0 theme.ts', ['open', 'config'], [], ['close', 'change']),
  b('SidebarRail', 'L3', 'nav + L1 Button/Badge/Icon + L2 Combobox', ['brandName', 'groups', 'activeRoute', 'collapsed', 'workspaces', 'activeWorkspaceId'], [], ['navigate', 'toggleCollapse', 'workspaceChange']),
  b('PageHeader', 'L3', 'header + L2 ActionBar + L1 Avatar + L1 Kbd', ['title', 'breadcrumbs'], ['subtitle', 'actions', 'locale', 'dark', 'timeZone', 'engineBadge'], ['action', 'navigate', 'localeChange', 'roleChange', 'toggleTheme', 'openCommandPalette', 'openThemeCustomizer']),
  b('DrawerShell', 'L3', 'native role=dialog slide-over + Escape', ['open', 'title'], ['description', 'width'], ['close'], ['default'], true),
  b('ChatThread', 'L3', 'L2 MarkdownView + streaming tool cards + quick prompts', ['messages'], ['streaming', 'quickPrompts'], ['send']),
  b('WorldMapCanvas', 'L3', 'L0 map-engine pure SVG choropleth world map + Data Table toggle', ['regions', 'metricLabel'], ['selectedCode'], ['selectRegion']),
  b('OrgChartCanvas', 'L3', 'L0 tree-engine pure SVG cubic connectors + collapsible L1 Avatar org cards', ['root'], ['selectedId'], ['selectNode']),
  b('RibbonBar', 'L3', 'Navree-grade tabbed command ribbon (groups, buttons, ToggleGroup, portaled DropdownMenu)', ['id', 'tabs', 'state'], ['role'], ['action', 'stateChange']),
  b('ActivityFeed', 'L3', 'Navree ActivityFeed + FeedRow (Avatar, UserText, Flag, severity Badge, Ack action)', ['items'], ['busyId', 'emptyTitle'], ['acknowledge']),

  // L4 WIDGETS (14)
  b('WidgetBoundary', 'L4', 'native ErrorBoundary / onErrorCaptured + Suspense + IntersectionObserver', ['widgetId', 'loadingMode', 'skeleton'], ['title', 'errorPolicy', 'allowFaultTest'], ['retry'], ['default'], true),
  b('KpiGridWidget', 'L4', 'TanStack Query + L2 StatTile', ['spec'], ['workspaceId'], [], [], true),
  b('DataTableWidget', 'L4', 'TanStack Query + L0 table-state/engine + L3 Table* Compounds', ['spec'], ['workspaceId', 'timeZone', 'locale', 'role'], ['navigate'], [], true),
  b('FormWidget', 'L4', 'TanStack Query (initialDataSource) + Mutation + L3 FormSection', ['spec'], ['workspaceId', 'role', 'timeZone', 'locale', 'dark'], ['submitted', 'cancel'], [], true),
  b('WizardWidget', 'L4', 'Multi-step form + per-step validation + TanStack Mutation', ['spec', 'workspaceId'], ['role', 'timeZone', 'locale', 'dark'], ['submitted'], [], true),
  b('ChartWidget', 'L4', 'TanStack Query + L3 ChartCanvas (own pure SVG)', ['spec'], ['workspaceId', 'dark'], [], [], true),
  b('DetailCardWidget', 'L4', 'TanStack Query + L1 CardSurface/Badge', ['spec'], ['workspaceId', 'timeZone', 'params'], [], [], true),
  b('EditorWidget', 'L4', 'TanStack Mutation + L3 HtmlStudioCanvas (own NodeEditor)', ['spec', 'workspaceId'], ['role', 'dark', 'locale'], ['saved'], [], true),
  b('RuleBuilderWidget', 'L4', 'TanStack Mutation + L3 FilterRuleBuilder', ['spec', 'workspaceId'], ['role'], ['saved'], [], true),
  b('GalleryWidget', 'L4', 'TanStack Query + L2 ModalDialog + L1 HtmlPreviewFrame', ['spec', 'workspaceId'], [], ['select'], [], true),
  b('KanbanWidget', 'L4', 'TanStack Query/Mutation + L3 SortableBoard + WIP rollback', ['spec', 'workspaceId'], ['role'], [], [], true),
  b('FlowWidget', 'L4', 'L3 FlowCanvas pure SVG workflow DAG + node inspector', ['spec', 'workspaceId'], [], [], [], true),
  b('TelemetryWidget', 'L4', 'TanStack Query + L2 Gauge/Timeline/CalendarHeatmap + L1 Flag/Sparkline/Meter', ['spec', 'workspaceId'], [], [], [], true),
  b('AiAssistantWidget', 'L4', 'L0 SSE streamAiChat + L3 ChatThread + tool-call cards', ['spec', 'workspaceId'], [], [], [], true),
  b('GeoMapWidget', 'L4', 'TanStack Query + L3 WorldMapCanvas + L1 Flag detail bar', ['spec', 'workspaceId'], [], [], [], true),
  b('VoiceConsoleWidget', 'L4', 'TanStack Query + L2 AudioWaveform + Vishing WebRTC/Sim console', ['spec', 'workspaceId'], [], [], [], true),
  b('OrgChartWidget', 'L4', 'TanStack Query + L3 OrgChartCanvas + employee risk inspector', ['spec', 'workspaceId'], [], [], [], true),
  b('MediaToolsWidget', 'L4', 'TanStack Query + L1 QrCode + L2 MarkdownView + DocumentViewer + ImageCropDialog', ['spec', 'workspaceId'], [], [], [], true),
  b('UiNodeWidget', 'L4', 'Universal recursive UiNode JSON interpreter + multi-protocol Region hydrator (REST/gRPC-Web/Navree)', ['spec', 'workspaceId'], ['role'], ['navigate'], [], true),
  b('CustomSlotWidget', 'L4', 'Registered studio slot + L4 WidgetBoundary', ['spec', 'workspaceId'], [], [], [], true),

  // L5 LAYOUTS (11)
  b('AppShellLayout', 'L5', 'L3 SidebarRail + PageHeader + CommandPalette + ThemeCustomizer', ['appSpec', 'activeRoute', 'pageTitle', 'breadcrumbs'], ['pageSubtitle', 'headerActions', 'engineBadge', 'themeConfig'], ['navigate', 'headerAction', 'workspaceChange', 'localeChange', 'roleChange', 'themeConfigChange', 'toggleTheme'], ['default']),
  b('DashboardGridLayout', 'L5', '12-col responsive CSS grid', [], [], [], ['main']),
  b('SplitDetailLayout', 'L5', '4/8 responsive split grid', [], [], [], ['aside', 'main']),
  b('SingleColumnLayout', 'L5', 'Vertical flex stack', [], [], [], ['main']),
  b('TabbedLayout', 'L5', 'Tab strip + isolated active slot', ['tabs', 'activeTabId'], [], ['tabChange'], ['default']),
  b('Stack', 'L5', 'Navree Stack [data-slot=stack][data-gap][data-align]', [], ['gap', 'align', 'span'], [], ['default']),
  b('Row', 'L5', 'Navree Row [data-slot=row][data-gap][data-align][data-justify][data-wrap]', [], ['gap', 'align', 'justify', 'wrap', 'scrollOnPhones', 'span'], [], ['default']),
  b('Grid', 'L5', 'Navree Grid (cols | fit rem | ratio fr) attribute-driven', [], ['cols', 'fit', 'ratio', 'gap', 'span'], [], ['default']),
  b('Container', 'L5', 'Navree Container (sm|md|lg|xl|full)', [], ['size', 'span'], [], ['default']),
  b('Section', 'L5', 'Navree Section (titled + optional collapsible)', [], ['title', 'description', 'bordered', 'collapsible', 'defaultOpen', 'gap', 'span'], [], ['default']),
  b('SplitPane', 'L5', 'Navree SplitPane (WAI-ARIA separator drag + Arrow keys + persist + collapse)', ['id'], ['direction', 'initialPercent', 'minPercent', 'maxPercent', 'collapsible', 'primaryLabel', 'secondaryLabel', 'span'], ['resize'], ['primary', 'secondary']),
] as const;
