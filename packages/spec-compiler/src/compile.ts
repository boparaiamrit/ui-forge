import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import {
  AppSpecSchema,
  COMPONENT_CONTRACTS,
  DEPENDENCY_MATRIX,
  PageSpecSchema,
  validatePageSemantics,
  type AppSpec,
  type LayoutNode,
  type PageSpec,
  type WidgetSpec,
} from '@ui-forge/contracts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FORGE_ROOT = path.resolve(__dirname, '../../..');
const SPECS_DIR = path.join(FORGE_ROOT, 'specs');
const REACT_GEN_DIR = path.join(FORGE_ROOT, 'targets/react-app/src/generated');
const VUE_GEN_DIR = path.join(FORGE_ROOT, 'targets/vue-app/src/generated');
const MATRIX_OUT = path.join(FORGE_ROOT, 'generated/contract-matrix.json');

type TargetKind = 'react' | 'vue' | 'all';

function parseTargetArg(): TargetKind {
  const idx = process.argv.indexOf('--target');
  const val = idx >= 0 ? process.argv[idx + 1] : 'all';
  if (val === 'react' || val === 'vue' || val === 'all') return val;
  throw new Error(`Invalid --target "${val}". Expected react | vue | all.`);
}

function toPascalCase(id: string): string {
  return id
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join('');
}

function writeCleanFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function resetDir(dirPath: string): void {
  if (fs.existsSync(dirPath)) fs.rmSync(dirPath, { recursive: true, force: true });
  fs.mkdirSync(dirPath, { recursive: true });
}

function loadAndValidateSpecs(): { app: AppSpec; pages: PageSpec[] } {
  const appRaw = yaml.load(fs.readFileSync(path.join(SPECS_DIR, 'app.yaml'), 'utf8'));
  const app = AppSpecSchema.parse(appRaw);

  const pagesDir = path.join(SPECS_DIR, 'pages');
  const files = fs
    .readdirSync(pagesDir)
    .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml') || f.endsWith('.json'))
    .sort();

  const pages: PageSpec[] = [];
  let errorCount = 0;

  for (const file of files) {
    const raw = yaml.load(fs.readFileSync(path.join(pagesDir, file), 'utf8'));
    const page = PageSpecSchema.parse(raw);
    const diagnostics = validatePageSemantics(page);
    for (const d of diagnostics) {
      const prefix = d.level === 'error' ? 'ERROR' : 'WARN';
      console.log(`[spec-compiler:${prefix}] ${file} (${d.rule}): ${d.message}`);
      if (d.level === 'error') errorCount++;
    }
    pages.push(page);
  }

  if (errorCount > 0) {
    throw new Error(`Spec semantic validation failed with ${errorCount} error(s).`);
  }
  return { app, pages };
}

function widgetComponentName(type: WidgetSpec['type']): string {
  switch (type) {
    case 'kpi-grid': return 'KpiGridWidget';
    case 'data-table': return 'DataTableWidget';
    case 'form': return 'FormWidget';
    case 'wizard': return 'WizardWidget';
    case 'chart': return 'ChartWidget';
    case 'detail-card': return 'DetailCardWidget';
    case 'editor': return 'EditorWidget';
    case 'rule-builder': return 'RuleBuilderWidget';
    case 'gallery': return 'GalleryWidget';
    case 'kanban': return 'KanbanWidget';
    case 'flow': return 'FlowWidget';
    case 'telemetry': return 'TelemetryWidget';
    case 'ai-chat': return 'AiAssistantWidget';
    case 'geo-map': return 'GeoMapWidget';
    case 'voice-console': return 'VoiceConsoleWidget';
    case 'org-chart': return 'OrgChartWidget';
    case 'media-tools': return 'MediaToolsWidget';
    case 'ui-node': return 'UiNodeWidget';
    case 'custom-slot': return 'CustomSlotWidget';
  }
}

function layoutComponentName(layout: PageSpec['layout']): string | null {
  switch (layout) {
    case 'dashboard-grid': return 'DashboardGridLayout';
    case 'split-detail': return 'SplitDetailLayout';
    case 'single-column': return 'SingleColumnLayout';
    case 'tabbed': return 'TabbedLayout';
    case 'composed': return null;
  }
}

function collectLayoutPrimitives(
  node: LayoutNode,
  primitives: Set<string>,
  tabNodes: { id: string; defaultTabId: string; tabs: { id: string; label: string; badge?: string }[] }[],
): void {
  switch (node.type) {
    case 'stack':
      primitives.add('Stack');
      node.children.forEach((c) => collectLayoutPrimitives(c, primitives, tabNodes));
      break;
    case 'row':
      primitives.add('Row');
      node.children.forEach((c) => collectLayoutPrimitives(c, primitives, tabNodes));
      break;
    case 'grid':
      primitives.add('Grid');
      node.children.forEach((c) => collectLayoutPrimitives(c, primitives, tabNodes));
      break;
    case 'container':
      primitives.add('Container');
      node.children.forEach((c) => collectLayoutPrimitives(c, primitives, tabNodes));
      break;
    case 'section':
      primitives.add('Section');
      node.children.forEach((c) => collectLayoutPrimitives(c, primitives, tabNodes));
      break;
    case 'split':
      primitives.add('SplitPane');
      collectLayoutPrimitives(node.primary, primitives, tabNodes);
      collectLayoutPrimitives(node.secondary, primitives, tabNodes);
      break;
    case 'tabs':
      primitives.add('TabbedLayout');
      tabNodes.push({
        id: node.id,
        defaultTabId: node.tabs[0]!.id,
        tabs: node.tabs.map((t) => ({ id: t.id, label: t.label, badge: t.badge })),
      });
      node.tabs.forEach((t) => collectLayoutPrimitives(t.child, primitives, tabNodes));
      break;
    case 'widget':
      break;
  }
}

function emitReactTarget(app: AppSpec, pages: PageSpec[]): void {
  resetDir(REACT_GEN_DIR);

  writeCleanFile(
    path.join(REACT_GEN_DIR, 'app-spec.ts'),
    `// AUTO-GENERATED by @ui-forge/spec-compiler from specs/app.yaml — DO NOT EDIT MANUALLY
import type { AppSpec } from '@ui-forge/contracts';

export const APP_SPEC: AppSpec = ${JSON.stringify(app, null, 2)} as const;
`,
  );

  for (const page of pages) {
    const pageName = `${toPascalCase(page.id)}Page`;
    const layoutComp = layoutComponentName(page.layout);
    const hasDrawers = page.drawers.length > 0;
    const isTabbed = page.layout === 'tabbed';
    const isComposed = page.layout === 'composed' && Boolean(page.layoutTree);

    const layoutPrimitives = new Set<string>();
    const composedTabNodes: { id: string; defaultTabId: string; tabs: { id: string; label: string; badge?: string }[] }[] = [];
    if (layoutComp) layoutPrimitives.add(layoutComp);
    if (isComposed && page.layoutTree) {
      collectLayoutPrimitives(page.layoutTree, layoutPrimitives, composedTabNodes);
    }

    const eagerTypes = new Set(page.widgets.filter((w) => w.loading === 'eager').map((w) => w.type));
    const lazyTypes = new Set(page.widgets.filter((w) => w.loading !== 'eager').map((w) => w.type));
    if (hasDrawers) lazyTypes.add('form');

    const directImports = [
      `import { WidgetBoundary } from '@ui-forge/react-blocks/widgets/WidgetBoundary';`,
      ...Array.from(layoutPrimitives).sort().map((p) => `import { ${p} } from '@ui-forge/react-blocks/layouts/${p}';`),
      ...(hasDrawers ? [`import { DrawerShell } from '@ui-forge/react-blocks/compounds/DrawerShell';`] : []),
      ...Array.from(eagerTypes).map((t) => {
        const comp = widgetComponentName(t);
        return `import { ${comp} } from '@ui-forge/react-blocks/widgets/${comp}';`;
      }),
    ];

    const lazyDecls = Array.from(lazyTypes).map((t) => {
      const comp = widgetComponentName(t);
      return `const Lazy${comp} = React.lazy(() => import('@ui-forge/react-blocks/widgets/${comp}').then((m) => ({ default: m.${comp} })));`;
    });

    const widgetIndexById = new Map(page.widgets.map((w, i) => [w.id, i]));

    const renderWidgetInnerReact = (w: WidgetSpec, idx: number, spanAttr?: number | 'full'): string => {
      const comp = widgetComponentName(w.type);
      const tag = w.loading === 'eager' ? comp : `Lazy${comp}`;
      const extraProps =
        w.type === 'data-table'
          ? ' workspaceId={workspaceId} timeZone={timeZone} locale={locale} role={role} onNavigate={onNavigate}'
          : w.type === 'chart'
            ? ' workspaceId={workspaceId} dark={dark}'
            : w.type === 'detail-card'
              ? ' workspaceId={workspaceId} timeZone={timeZone} params={routeParams}'
              : w.type === 'editor'
                ? ' workspaceId={workspaceId} role={role} dark={dark} locale={locale}'
                : w.type === 'rule-builder'
                  ? ' workspaceId={workspaceId} role={role}'
                  : w.type === 'form'
                    ? ' workspaceId={workspaceId} role={role} timeZone={timeZone} locale={locale} dark={dark}'
                    : w.type === 'wizard' || w.type === 'kanban'
                      ? ' workspaceId={workspaceId} role={role}'
                      : w.type === 'ui-node'
                        ? ' workspaceId={workspaceId} role={role} onNavigate={onNavigate}'
                        : w.type === 'flow'
                          ? ''
                          : ' workspaceId={workspaceId}';

      const spanProp = spanAttr !== undefined ? ` data-span={${JSON.stringify(String(spanAttr))}}` : '';
      return `<div key="${w.id}"${spanProp} className="min-w-0">
          <WidgetBoundary
            widgetId="${w.id}"
            title={${JSON.stringify(w.title ?? w.id)}}
            loadingMode="${w.loading}"
            skeleton="${w.skeleton}"
            errorPolicy="${w.errorPolicy}"
            allowFaultTest={${w.allowFaultTest}}
          >
            <${tag} spec={PAGE_SPEC.widgets[${idx}] as any}${extraProps} />
          </WidgetBoundary>
        </div>`;
    };

    const renderReactLayoutNode = (node: LayoutNode, indent = '      '): string => {
      const sp = node.span !== undefined ? ` span={${JSON.stringify(node.span)}}` : '';
      switch (node.type) {
        case 'widget': {
          const idx = widgetIndexById.get(node.widgetId)!;
          return `${indent}${renderWidgetInnerReact(page.widgets[idx]!, idx, node.span)}`;
        }
        case 'stack':
          return `${indent}<Stack${node.gap !== undefined ? ` gap={${node.gap}}` : ''}${node.align ? ` align="${node.align}"` : ''}${sp}>\n${node.children.map((c) => renderReactLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Stack>`;
        case 'row':
          return `${indent}<Row${node.gap !== undefined ? ` gap={${node.gap}}` : ''}${node.align ? ` align="${node.align}"` : ''}${node.justify ? ` justify="${node.justify}"` : ''}${node.wrap ? ' wrap' : ''}${node.scrollOnPhones ? ' scrollOnPhones' : ''}${sp}>\n${node.children.map((c) => renderReactLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Row>`;
        case 'grid':
          return `${indent}<Grid${node.cols !== undefined ? ` cols={${node.cols}}` : ''}${node.fit !== undefined ? ` fit={${node.fit}}` : ''}${node.ratio ? ` ratio={${JSON.stringify(node.ratio)}}` : ''}${node.gap !== undefined ? ` gap={${node.gap}}` : ''}${sp}>\n${node.children.map((c) => renderReactLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Grid>`;
        case 'container':
          return `${indent}<Container${node.size ? ` size="${node.size}"` : ''}${sp}>\n${node.children.map((c) => renderReactLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Container>`;
        case 'section':
          return `${indent}<Section${node.title ? ` title={${JSON.stringify(node.title)}}` : ''}${node.description ? ` description={${JSON.stringify(node.description)}}` : ''}${node.bordered ? ' bordered' : ''}${node.collapsible ? ' collapsible' : ''}${node.defaultOpen === false ? ' defaultOpen={false}' : ''}${node.gap !== undefined ? ` gap={${node.gap}}` : ''}${sp}>\n${node.children.map((c) => renderReactLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Section>`;
        case 'split':
          return `${indent}<SplitPane id={${JSON.stringify(node.id)}}${node.direction ? ` direction="${node.direction}"` : ''}${node.initialPercent !== undefined ? ` initialPercent={${node.initialPercent}}` : ''}${node.minPercent !== undefined ? ` minPercent={${node.minPercent}}` : ''}${node.maxPercent !== undefined ? ` maxPercent={${node.maxPercent}}` : ''}${node.collapsible === false ? ' collapsible={false}' : ''}${node.primaryLabel ? ` primaryLabel={${JSON.stringify(node.primaryLabel)}}` : ''}${node.secondaryLabel ? ` secondaryLabel={${JSON.stringify(node.secondaryLabel)}}` : ''}${sp}\n${indent}  primary={\n${renderReactLayoutNode(node.primary, indent + '    ')}\n${indent}  }\n${indent}  secondary={\n${renderReactLayoutNode(node.secondary, indent + '    ')}\n${indent}  }\n${indent}/>`;
        case 'tabs': {
          const stateVar = `tab_${toPascalCase(node.id)}`;
          return `${indent}<TabbedLayout tabs={${JSON.stringify(node.tabs.map((t) => ({ id: t.id, label: t.label, badge: t.badge })))}} activeTabId={${stateVar}} onTabChange={set${stateVar}}>\n${node.tabs.map((t) => `${indent}  {${stateVar} === ${JSON.stringify(t.id)} ? (\n${renderReactLayoutNode(t.child, indent + '    ')}\n${indent}  ) : null}`).join('\n')}\n${indent}</TabbedLayout>`;
        }
      }
    };

    const renderLegacyWidgetJsx = (w: WidgetSpec, idx: number): string => {
      const colClass = page.layout === 'dashboard-grid' ? `lg:col-span-${w.colSpan} col-span-12` : 'col-span-12';
      const inner = `        <div key="${w.id}" className="${colClass}">\n          ${renderWidgetInnerReact(w, idx)}\n        </div>`;
      if (isTabbed && w.tabId) {
        return `        {activeTab === ${JSON.stringify(w.tabId)} ? (\n${inner}\n        ) : null}`;
      }
      return inner;
    };

    const asideWidgets = page.widgets.map((w, i) => ({ w, i })).filter(({ w }) => w.slot === 'aside');
    const mainWidgets = page.widgets.map((w, i) => ({ w, i })).filter(({ w }) => w.slot === 'main');

    const layoutBody =
      isComposed && page.layoutTree
        ? renderReactLayoutNode(page.layoutTree)
        : page.layout === 'split-detail'
          ? `      <${layoutComp}
        aside={<div className="flex flex-col gap-5">\n${asideWidgets.map(({ w, i }) => renderLegacyWidgetJsx(w, i)).join('\n')}\n        </div>}
        main={<div className="flex flex-col gap-5">\n${mainWidgets.map(({ w, i }) => renderLegacyWidgetJsx(w, i)).join('\n')}\n        </div>}
      />`
          : isTabbed
            ? `      <${layoutComp} tabs={PAGE_SPEC.tabs} activeTabId={activeTab} onTabChange={setActiveTab}>
${mainWidgets.map(({ w, i }) => renderLegacyWidgetJsx(w, i)).join('\n')}
      </${layoutComp}>`
            : `      <${layoutComp}>
${mainWidgets.map(({ w, i }) => renderLegacyWidgetJsx(w, i)).join('\n')}
      </${layoutComp}>`;

    const drawerJsx = hasDrawers
      ? page.drawers
          .map(
            (d, idx) => `      <DrawerShell
        open={activeDrawerId === ${JSON.stringify(d.id)}}
        title={${JSON.stringify(d.title)}}
        description={${JSON.stringify(d.description ?? '')}}
        width="${d.width}"
        onClose={() => onCloseDrawer()}
      >
        {activeDrawerId === ${JSON.stringify(d.id)} ? (
          <WidgetBoundary
            widgetId="${d.widget.id}"
            title={${JSON.stringify(d.title)}}
            loadingMode="onInteract"
            skeleton="form"
            errorPolicy="isolate"
            allowFaultTest={false}
          >
            <LazyFormWidget
              spec={PAGE_SPEC.drawers[${idx}]!.widget}
              workspaceId={workspaceId}
              role={role}
              timeZone={timeZone}
              locale={locale}
              dark={dark}
              onSubmitted={() => onCloseDrawer()}
              onCancel={() => onCloseDrawer()}
            />
          </WidgetBoundary>
        ) : null}
      </DrawerShell>`,
          )
          .join('\n')
      : '';

    const tabStateHooks = [
      ...(isTabbed ? [`  const [activeTab, setActiveTab] = React.useState(PAGE_SPEC.tabs[0]!.id);`] : []),
      ...composedTabNodes.map(
        (tn) => `  const [tab_${toPascalCase(tn.id)}, settab_${toPascalCase(tn.id)}] = React.useState(${JSON.stringify(tn.defaultTabId)});`,
      ),
    ];

    const code = `// AUTO-GENERATED by @ui-forge/spec-compiler from specs/pages/${page.id}.yaml — DO NOT EDIT MANUALLY
import * as React from 'react';
import type { LocaleCode, PageSpec, RoleProfile } from '@ui-forge/contracts';
${directImports.join('\n')}

${lazyDecls.join('\n')}

export const PAGE_SPEC: PageSpec = ${JSON.stringify(page, null, 2)} as const;

export interface GeneratedPageProps {
  workspaceId: string;
  timeZone: string;
  locale: LocaleCode;
  role: RoleProfile;
  dark: boolean;
  routeParams: Record<string, string>;
  activeDrawerId: string | null;
  onCloseDrawer: () => void;
  onNavigate: (to: string) => void;
}

export function ${pageName}({
  workspaceId,
  timeZone,
  locale,
  role,
  dark,
  routeParams,
  activeDrawerId,
  onCloseDrawer,
  onNavigate,
}: GeneratedPageProps) {
${tabStateHooks.join('\n')}
  return (
    <>
${layoutBody}
${drawerJsx}
    </>
  );
}

export default ${pageName};
`;
    writeCleanFile(path.join(REACT_GEN_DIR, 'pages', `${page.id}.page.tsx`), code);
  }

  const manifestEntries = pages
    .map(
      (p) => `  {
    id: ${JSON.stringify(p.id)},
    route: ${JSON.stringify(p.route)},
    title: ${JSON.stringify(p.title)},
    subtitle: ${JSON.stringify(p.subtitle ?? '')},
    breadcrumbs: ${JSON.stringify(p.breadcrumbs)},
    headerActions: ${JSON.stringify(p.headerActions)},
    component: React.lazy(() => import('./pages/${p.id}.page')),
  }`,
    )
    .join(',\n');

  writeCleanFile(
    path.join(REACT_GEN_DIR, 'route-manifest.ts'),
    `// AUTO-GENERATED by @ui-forge/spec-compiler — DO NOT EDIT MANUALLY
import * as React from 'react';
import type { ActionSpec } from '@ui-forge/contracts';
import type { GeneratedPageProps } from './pages/${pages[0]!.id}.page';

export interface CompiledReactRoute {
  id: string;
  route: string;
  title: string;
  subtitle: string;
  breadcrumbs: { label: string; to?: string }[];
  headerActions: ActionSpec[];
  component: React.LazyExoticComponent<React.ComponentType<GeneratedPageProps>>;
}

export const COMPILED_ROUTES: CompiledReactRoute[] = [
${manifestEntries}
];
`,
  );
}

function emitVueTarget(app: AppSpec, pages: PageSpec[]): void {
  resetDir(VUE_GEN_DIR);

  writeCleanFile(
    path.join(VUE_GEN_DIR, 'app-spec.ts'),
    `// AUTO-GENERATED by @ui-forge/spec-compiler from specs/app.yaml — DO NOT EDIT MANUALLY
import type { AppSpec } from '@ui-forge/contracts';

export const APP_SPEC: AppSpec = ${JSON.stringify(app, null, 2)} as const;
`,
  );

  for (const page of pages) {
    const layoutComp = layoutComponentName(page.layout);
    const hasDrawers = page.drawers.length > 0;
    const isTabbed = page.layout === 'tabbed';
    const isComposed = page.layout === 'composed' && Boolean(page.layoutTree);

    const layoutPrimitives = new Set<string>();
    const composedTabNodes: { id: string; defaultTabId: string; tabs: { id: string; label: string; badge?: string }[] }[] = [];
    if (layoutComp) layoutPrimitives.add(layoutComp);
    if (isComposed && page.layoutTree) {
      collectLayoutPrimitives(page.layoutTree, layoutPrimitives, composedTabNodes);
    }

    const eagerTypes = new Set(page.widgets.filter((w) => w.loading === 'eager').map((w) => w.type));
    const lazyTypes = new Set(page.widgets.filter((w) => w.loading !== 'eager').map((w) => w.type));
    if (hasDrawers) lazyTypes.add('form');

    const vueImports = [
      ...(lazyTypes.size > 0 ? ['defineAsyncComponent'] : []),
      ...(isTabbed || composedTabNodes.length > 0 ? ['ref'] : []),
    ];

    const vueDirectImports = [
      `import WidgetBoundary from '@ui-forge/vue-blocks/widgets/WidgetBoundary';`,
      ...Array.from(layoutPrimitives).sort().map((p) => `import ${p} from '@ui-forge/vue-blocks/layouts/${p}';`),
      ...(hasDrawers ? [`import DrawerShell from '@ui-forge/vue-blocks/compounds/DrawerShell';`] : []),
      ...Array.from(eagerTypes).map((t) => {
        const comp = widgetComponentName(t);
        return `import ${comp} from '@ui-forge/vue-blocks/widgets/${comp}';`;
      }),
    ];

    const asyncDecls = Array.from(lazyTypes).map((t) => {
      const comp = widgetComponentName(t);
      return `const Async${comp} = defineAsyncComponent(() => import('@ui-forge/vue-blocks/widgets/${comp}'));`;
    });

    const widgetIndexById = new Map(page.widgets.map((w, i) => [w.id, i]));

    const renderWidgetInnerVue = (w: WidgetSpec, idx: number, spanAttr?: number | 'full'): string => {
      const comp = widgetComponentName(w.type);
      const tag = w.loading === 'eager' ? comp : `Async${comp}`;
      const extraProps =
        w.type === 'data-table'
          ? ' :workspace-id="workspaceId" :time-zone="timeZone" :locale="locale" :role="role" @navigate="emit(\'navigate\', $event)"'
          : w.type === 'chart'
            ? ' :workspace-id="workspaceId" :dark="dark"'
            : w.type === 'detail-card'
              ? ' :workspace-id="workspaceId" :time-zone="timeZone" :params="routeParams"'
              : w.type === 'editor'
                ? ' :workspace-id="workspaceId" :role="role" :dark="dark" :locale="locale"'
                : w.type === 'rule-builder'
                  ? ' :workspace-id="workspaceId" :role="role"'
                  : w.type === 'form'
                    ? ' :workspace-id="workspaceId" :role="role" :time-zone="timeZone" :locale="locale" :dark="dark"'
                    : w.type === 'wizard' || w.type === 'kanban'
                      ? ' :workspace-id="workspaceId" :role="role"'
                      : w.type === 'ui-node'
                        ? ' :workspace-id="workspaceId" :role="role" @navigate="emit(\'navigate\', $event)"'
                        : w.type === 'flow'
                          ? ''
                          : ' :workspace-id="workspaceId"';

      const spanProp = spanAttr !== undefined ? ` data-span="${String(spanAttr)}"` : '';
      return `<div${spanProp} class="min-w-0">
          <WidgetBoundary
            widget-id="${w.id}"
            :title='${JSON.stringify(w.title ?? w.id)}'
            loading-mode="${w.loading}"
            skeleton="${w.skeleton}"
            error-policy="${w.errorPolicy}"
            :allow-fault-test="${w.allowFaultTest}"
          >
            <${tag} :spec="(PAGE_SPEC.widgets[${idx}] as any)"${extraProps} />
          </WidgetBoundary>
        </div>`;
    };

    const renderVueLayoutNode = (node: LayoutNode, indent = '  '): string => {
      const sp = node.span !== undefined ? (typeof node.span === 'number' ? ` :span="${node.span}"` : ` span="${node.span}"`) : '';
      switch (node.type) {
        case 'widget': {
          const idx = widgetIndexById.get(node.widgetId)!;
          return `${indent}${renderWidgetInnerVue(page.widgets[idx]!, idx, node.span)}`;
        }
        case 'stack':
          return `${indent}<Stack${node.gap !== undefined ? ` :gap="${node.gap}"` : ''}${node.align ? ` align="${node.align}"` : ''}${sp}>\n${node.children.map((c) => renderVueLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Stack>`;
        case 'row':
          return `${indent}<Row${node.gap !== undefined ? ` :gap="${node.gap}"` : ''}${node.align ? ` align="${node.align}"` : ''}${node.justify ? ` justify="${node.justify}"` : ''}${node.wrap ? ' wrap' : ''}${node.scrollOnPhones ? ' scroll-on-phones' : ''}${sp}>\n${node.children.map((c) => renderVueLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Row>`;
        case 'grid':
          return `${indent}<Grid${node.cols !== undefined ? ` :cols="${node.cols}"` : ''}${node.fit !== undefined ? ` :fit="${node.fit}"` : ''}${node.ratio ? ` :ratio="${JSON.stringify(node.ratio)}"` : ''}${node.gap !== undefined ? ` :gap="${node.gap}"` : ''}${sp}>\n${node.children.map((c) => renderVueLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Grid>`;
        case 'container':
          return `${indent}<Container${node.size ? ` size="${node.size}"` : ''}${sp}>\n${node.children.map((c) => renderVueLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Container>`;
        case 'section':
          return `${indent}<Section${node.title ? ` :title='${JSON.stringify(node.title)}'` : ''}${node.description ? ` :description='${JSON.stringify(node.description)}'` : ''}${node.bordered ? ' bordered' : ''}${node.collapsible ? ' collapsible' : ''}${node.defaultOpen === false ? ' :default-open="false"' : ''}${node.gap !== undefined ? ` :gap="${node.gap}"` : ''}${sp}>\n${node.children.map((c) => renderVueLayoutNode(c, indent + '  ')).join('\n')}\n${indent}</Section>`;
        case 'split':
          return `${indent}<SplitPane id="${node.id}"${node.direction ? ` direction="${node.direction}"` : ''}${node.initialPercent !== undefined ? ` :initial-percent="${node.initialPercent}"` : ''}${node.minPercent !== undefined ? ` :min-percent="${node.minPercent}"` : ''}${node.maxPercent !== undefined ? ` :max-percent="${node.maxPercent}"` : ''}${node.collapsible === false ? ' :collapsible="false"' : ''}${node.primaryLabel ? ` :primary-label='${JSON.stringify(node.primaryLabel)}'` : ''}${node.secondaryLabel ? ` :secondary-label='${JSON.stringify(node.secondaryLabel)}'` : ''}${sp}>\n${indent}  <template #primary>\n${renderVueLayoutNode(node.primary, indent + '    ')}\n${indent}  </template>\n${indent}  <template #secondary>\n${renderVueLayoutNode(node.secondary, indent + '    ')}\n${indent}  </template>\n${indent}</SplitPane>`;
        case 'tabs': {
          const stateVar = `tab_${toPascalCase(node.id)}`;
          return `${indent}<TabbedLayout :tabs='${JSON.stringify(node.tabs.map((t) => ({ id: t.id, label: t.label, badge: t.badge })))}' :active-tab-id="${stateVar}" @tab-change="${stateVar} = $event">\n${node.tabs.map((t) => `${indent}  <template v-if="${stateVar} === '${t.id}'">\n${renderVueLayoutNode(t.child, indent + '    ')}\n${indent}  </template>`).join('\n')}\n${indent}</TabbedLayout>`;
        }
      }
    };

    const renderLegacyWidgetVue = (w: WidgetSpec, idx: number): string => {
      const colClass = page.layout === 'dashboard-grid' ? `lg:col-span-${w.colSpan} col-span-12` : 'col-span-12';
      const vIfAttr = isTabbed && w.tabId ? ` v-if="activeTab === '${w.tabId}'"` : '';
      return `        <div${vIfAttr} class="${colClass}">\n          ${renderWidgetInnerVue(w, idx)}\n        </div>`;
    };

    const asideWidgets = page.widgets.map((w, i) => ({ w, i })).filter(({ w }) => w.slot === 'aside');
    const mainWidgets = page.widgets.map((w, i) => ({ w, i })).filter(({ w }) => w.slot === 'main');

    const templateBody =
      isComposed && page.layoutTree
        ? renderVueLayoutNode(page.layoutTree)
        : page.layout === 'split-detail'
          ? `  <${layoutComp}>
    <template #aside>
      <div class="flex flex-col gap-5">
${asideWidgets.map(({ w, i }) => renderLegacyWidgetVue(w, i)).join('\n')}
      </div>
    </template>
    <template #main>
      <div class="flex flex-col gap-5">
${mainWidgets.map(({ w, i }) => renderLegacyWidgetVue(w, i)).join('\n')}
      </div>
    </template>
  </${layoutComp}>`
          : isTabbed
            ? `  <${layoutComp} :tabs="PAGE_SPEC.tabs" :active-tab-id="activeTab" @tab-change="activeTab = $event">
${mainWidgets.map(({ w, i }) => renderLegacyWidgetVue(w, i)).join('\n')}
  </${layoutComp}>`
            : `  <${layoutComp}>
${mainWidgets.map(({ w, i }) => renderLegacyWidgetVue(w, i)).join('\n')}
  </${layoutComp}>`;

    const drawerTpl = hasDrawers
      ? page.drawers
          .map(
            (d, idx) => `  <DrawerShell
    :open="activeDrawerId === '${d.id}'"
    :title='${JSON.stringify(d.title)}'
    :description='${JSON.stringify(d.description ?? '')}'
    width="${d.width}"
    @close="emit('closeDrawer')"
  >
    <WidgetBoundary
      v-if="activeDrawerId === '${d.id}'"
      widget-id="${d.widget.id}"
      :title='${JSON.stringify(d.title)}'
      loading-mode="onInteract"
      skeleton="form"
      error-policy="isolate"
      :allow-fault-test="false"
    >
      <AsyncFormWidget
        :spec="PAGE_SPEC.drawers[${idx}]!.widget"
        :workspace-id="workspaceId"
        :role="role"
        :time-zone="timeZone"
        :locale="locale"
        :dark="dark"
        @submitted="emit('closeDrawer')"
        @cancel="emit('closeDrawer')"
      />
    </WidgetBoundary>
  </DrawerShell>`,
          )
          .join('\n')
      : '';

    const tabRefs = [
      ...(isTabbed ? [`const activeTab = ref(PAGE_SPEC.tabs[0]!.id);`] : []),
      ...composedTabNodes.map((tn) => `const tab_${toPascalCase(tn.id)} = ref(${JSON.stringify(tn.defaultTabId)});`),
    ];

    const sfc = `<!-- AUTO-GENERATED by @ui-forge/spec-compiler from specs/pages/${page.id}.yaml — DO NOT EDIT MANUALLY -->
<script setup lang="ts">
${vueImports.length > 0 ? `import { ${vueImports.join(', ')} } from 'vue';` : ''}
import type { LocaleCode, PageSpec, RoleProfile } from '@ui-forge/contracts';
${vueDirectImports.join('\n')}

${asyncDecls.join('\n')}

const PAGE_SPEC: PageSpec = ${JSON.stringify(page, null, 2)} as const;
${tabRefs.join('\n')}

defineProps<{
  workspaceId: string;
  timeZone: string;
  locale: LocaleCode;
  role: RoleProfile;
  dark: boolean;
  routeParams: Record<string, string>;
  activeDrawerId: string | null;
}>();

const emit = defineEmits<{
  closeDrawer: [];
  navigate: [to: string];
}>();
</script>

<template>
${templateBody}
${drawerTpl}
</template>
`;
    writeCleanFile(path.join(VUE_GEN_DIR, 'pages', `${page.id}.page.vue`), sfc);
  }

  const vueRoutes = pages
    .map((p) => {
      const vuePath = p.route.replace(/\$([a-zA-Z0-9_]+)/g, ':$1');
      return `  {
    id: ${JSON.stringify(p.id)},
    path: ${JSON.stringify(vuePath)},
    title: ${JSON.stringify(p.title)},
    subtitle: ${JSON.stringify(p.subtitle ?? '')},
    breadcrumbs: ${JSON.stringify(p.breadcrumbs)},
    headerActions: ${JSON.stringify(p.headerActions)},
    component: () => import('./pages/${p.id}.page.vue'),
  }`;
    })
    .join(',\n');

  writeCleanFile(
    path.join(VUE_GEN_DIR, 'route-manifest.ts'),
    `// AUTO-GENERATED by @ui-forge/spec-compiler — DO NOT EDIT MANUALLY
import type { ActionSpec } from '@ui-forge/contracts';

export interface CompiledVueRoute {
  id: string;
  path: string;
  title: string;
  subtitle: string;
  breadcrumbs: { label: string; to?: string }[];
  headerActions: ActionSpec[];
  component: () => Promise<unknown>;
}

export const COMPILED_ROUTES: CompiledVueRoute[] = [
${vueRoutes}
];
`,
  );
}

function emitContractMatrix(app: AppSpec, pages: PageSpec[]): void {
  const matrix = {
    generatedAt: new Date().toISOString(),
    app: { name: app.name, version: app.version, workspaces: app.workspaces.length },
    layers: DEPENDENCY_MATRIX,
    components: COMPONENT_CONTRACTS,
    compiledPages: pages.map((p) => ({
      id: p.id,
      route: p.route,
      layout: p.layout,
      hasLayoutTree: Boolean(p.layoutTree),
      tabs: p.tabs.map((t) => t.id),
      widgets: p.widgets.map((w) => ({
        id: w.id,
        type: w.type,
        slot: w.slot,
        loading: w.loading,
        skeleton: w.skeleton,
        errorPolicy: w.errorPolicy,
      })),
    })),
  };
  writeCleanFile(MATRIX_OUT, JSON.stringify(matrix, null, 2));
}

const target = parseTargetArg();
const { app, pages } = loadAndValidateSpecs();
emitContractMatrix(app, pages);

if (target === 'react' || target === 'all') {
  emitReactTarget(app, pages);
  console.log(`[spec-compiler] Emitted React 19 + Vite target (${pages.length} lazy pages) -> targets/react-app/src/generated`);
}
if (target === 'vue' || target === 'all') {
  emitVueTarget(app, pages);
  console.log(`[spec-compiler] Emitted Vue 3.5 + Vite target (${pages.length} lazy SFC pages) -> targets/vue-app/src/generated`);
}
console.log(`[spec-compiler] Wrote contract matrix -> generated/contract-matrix.json`);
