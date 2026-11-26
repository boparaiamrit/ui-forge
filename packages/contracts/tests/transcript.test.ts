import assert from 'node:assert/strict';
import {
  addConditionToGroup,
  addSubGroup,
  assertBoundedPageSize,
  assertNoHierarchyCycle,
  assertSafePlainText,
  buildMonthGrid,
  buildTableUrlSearch,
  checkWidgetCompatibility,
  clampCropTransform,
  computeCartesianChart,
  computeCropSourceRect,
  computeDonutSlices,
  computeFloatingPosition,
  computeFlowEdges,
  computeFunnelStages,
  computeGaugeGeometry,
  computeOrgTreeLayout,
  computeSelectionFlags,
  computeSparklineGeometry,
  computeWaveformBars,
  collectUiRegions,
  contrastRatio,
  COUNTRIES,
  countFilterConditions,
  createDefaultFilterTree,
  DEFAULT_THEME_CONFIG,
  describeFilterTree,
  downgradeUiNode,
  DSL_VOCAB_VERSION,
  encodeQrMatrix,
  foldLocalizedDigits,
  formatCallDuration,
  formatDateRangeValue,
  formatPhoneE164,
  getVisibleTableColumns,
  ICON_PATHS,
  InputSecurityError,
  lookupCountry,
  lttbDownsample,
  moveSortableItem,
  niceMaxValue,
  normalizeGridRatio,
  normalizeTime24,
  PageSpecSchema,
  parseDateRange,
  parseHexColor,
  parseMarkdown,
  parseSafeJsonPayload,
  parseTime24,
  pickReadableForeground,
  quantizeGeoRegions,
  quantizeHeatmapCells,
  readTableUrlState,
  removeFilterNode,
  resolveDatePreset,
  resolveIconMarkup,
  resolveTemplate,
  resolveThemeVariables,
  sanitizeMarkdownUrl,
  snapFitRem,
  snapGap,
  splitPhoneE164,
  THEME_PRESETS,
  todayIsoInTimeZone,
  UI_NODE_VOCAB_VERSION,
  UiNodeSchema,
  updateCondition,
  updateGroup,
  validateGovernanceSpecs,
  validateLayoutTree,
  validatePageSemantics,
  validateUiNodeTree,
  type FilterFieldDef,
  type LayoutNode,
  type SortableColumn,
} from '../src/index';

/**
 * Navree-Inspired Deterministic No-Browser L0 Transcript Tests
 * Proves every pure L0 engine (Theme, Dates, Filter Tree, Table State, Layout Grammar,
 * Icons, Flags/Phone E.164, Pure SVG Charts, Sortable Kanban WIP, Flow DAG, Table Core, Protocol v3)
 * behaves identically before React or Vue ever mounts.
 */

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log('=== L0 Core Deterministic Transcript Suite (Zero-Dep v3) ===');

test('Theme: strict hex parser rejects CSS injection & expands 3-digit hex', () => {
  assert.equal(parseHexColor('#0f0'), '#00ff00');
  assert.equal(parseHexColor('#1D4ED8'), '#1d4ed8');
  assert.equal(parseHexColor('#1d4ed8; background: url(evil)'), null);
  assert.equal(parseHexColor('rgb(0,0,0)'), null);
  assert.equal(parseHexColor(''), null);
});

test('Theme: WCAG contrast & readable foreground across all 6 presets (light + dark)', () => {
  assert.equal(pickReadableForeground('#1d4ed8'), '#ffffff');
  assert.equal(pickReadableForeground('#3dff8f'), '#0a0e0c');
  assert.ok(contrastRatio('#1d4ed8', '#ffffff') >= 6.0);
  for (const preset of THEME_PRESETS) {
    const light = resolveThemeVariables({ ...DEFAULT_THEME_CONFIG, preset: preset.id, mode: 'light' });
    const dark = resolveThemeVariables({ ...DEFAULT_THEME_CONFIG, preset: preset.id, mode: 'dark' });
    assert.ok(light.accentContrast >= 4.5, `${preset.id} light contrast ${light.accentContrast} < 4.5`);
    assert.ok(dark.accentContrast >= 4.5, `${preset.id} dark contrast ${dark.accentContrast} < 4.5`);
  }
});

test('Theme: custom primary hex + sharp radius + compact density emit exact CSS vars', () => {
  const res = resolveThemeVariables({
    preset: 'navree-emerald',
    mode: 'dark',
    customPrimaryHex: '#be123c',
    radius: 'sharp',
    density: 'compact',
  });
  assert.equal(res.dark, true);
  assert.equal(res.vars['--hf-primary'], '#be123c');
  assert.equal(res.vars['--hf-radius-sm'], '0.125rem');
  assert.equal(res.vars['--hf-control-h'], '1.875rem');
});

test('Dates: workspace timezone today differs cleanly across midnight boundary', () => {
  const instant = new Date('2026-11-26T21:30:00Z');
  assert.equal(todayIsoInTimeZone('UTC', instant), '2026-11-26');
  assert.equal(todayIsoInTimeZone('Asia/Dubai', instant), '2026-11-27');
});

test('Dates: 42-cell month grid aligns Monday-first and marks range edges', () => {
  const grid = buildMonthGrid(2026, 11, {
    todayIso: '2026-11-26',
    rangeFrom: '2026-11-10',
    rangeTo: '2026-11-15',
  });
  assert.equal(grid.length, 42);
  assert.equal(grid.find((c) => c.iso === '2026-11-10')!.isRangeStart, true);
  assert.equal(grid.find((c) => c.iso === '2026-11-12')!.isInRange, true);
  assert.equal(grid.find((c) => c.iso === '2026-11-15')!.isRangeEnd, true);
});

test('Dates: presets + range reversal + Arabic-Indic & Devanagari digit folding', () => {
  const fixedNow = new Date('2026-11-26T10:00:00Z');
  assert.deepEqual(resolveDatePreset('last-7-days', 'UTC', fixedNow), { from: '2026-11-20', to: '2026-11-26' });
  assert.deepEqual(resolveDatePreset('this-quarter', 'UTC', fixedNow), { from: '2026-10-01', to: '2026-12-31' });
  assert.equal(formatDateRangeValue('2026-11-20', '2026-11-10'), '2026-11-10..2026-11-20');
  assert.deepEqual(parseDateRange('2026-11-01..2026-11-30'), { from: '2026-11-01', to: '2026-11-30' });
  assert.equal(foldLocalizedDigits('٤٨٢٩١٠'), '482910');
  assert.equal(foldLocalizedDigits('०९:३०'), '09:30');
  assert.deepEqual(parseTime24('٠٩:٣٠'), { hours: 9, minutes: 30 });
  assert.equal(normalizeTime24(9, 5), '09:05');
});

test('FilterTree: add condition, add nested OR group, negate, update field, describe, remove', () => {
  const fields: FilterFieldDef[] = [
    { id: 'department', label: 'Department', type: 'enum', options: [{ value: 'Finance', label: 'Finance' }] },
    { id: 'riskScore', label: 'Risk Score', type: 'number' },
  ];
  let tree = createDefaultFilterTree(fields);
  assert.equal(countFilterConditions(tree), 1);
  tree = addConditionToGroup(tree, tree.id, fields);
  const secondId = tree.children[1]!.id;
  tree = updateCondition(tree, secondId, { field: 'riskScore', operator: 'gt', value: '60' }, fields);
  tree = addSubGroup(tree, tree.id, fields);
  assert.equal(countFilterConditions(tree), 3);
  const subGroup = tree.children[2]!;
  assert.equal(subGroup.kind, 'group');
  tree = updateGroup(tree, subGroup.id, { negate: true });
  const summary = describeFilterTree(tree, fields);
  assert.ok(summary.includes('Department equals "Finance"'));
  assert.ok(summary.includes('Risk Score gt "60"'));
  assert.ok(summary.includes('NOT ('));
  tree = removeFilterNode(tree, subGroup.id);
  assert.equal(countFilterConditions(tree), 2);
});

test('TableState & TableCore: URL roundtrip + visible columns + selection flags', () => {
  const qs = buildTableUrlSearch('other_q=keep', 'campaigns-table', {
    search: 'mfa',
    page: 2,
    sortBy: 'targets',
    sortDir: 'desc',
    filters: { status: 'running', launchedRange: '2026-11-01..2026-11-26' },
  });
  assert.ok(qs.includes('other_q=keep'));
  const decoded = readTableUrlState(`?${qs}`, 'campaigns-table', true);
  assert.equal(decoded.search, 'mfa');
  assert.equal(decoded.page, 2);
  assert.equal(decoded.sortBy, 'targets');
  assert.equal(decoded.sortDir, 'desc');
  assert.equal(decoded.filters.status, 'running');
  assert.equal(decoded.filters.launchedRange, '2026-11-01..2026-11-26');

  const cols = getVisibleTableColumns(
    [
      { id: 'a', accessorKey: 'a', header: 'A', kind: 'text', sortable: true, hideable: true, align: 'start' },
      { id: 'b', accessorKey: 'b', header: 'B', kind: 'text', sortable: true, hideable: true, align: 'start' },
    ],
    ['b'],
  );
  assert.equal(cols.length, 1);
  assert.deepEqual(computeSelectionFlags([{ id: '1' }, { id: '2' }], ['1']), { allChecked: false, someChecked: true });
  assert.deepEqual(computeSelectionFlags([{ id: '1' }, { id: '2' }], ['1', '2']), { allChecked: true, someChecked: false });
});

test('LayoutGrammar: Navree gap/fit/ratio normalization & recursive tree validation', () => {
  assert.equal(snapGap(7), '8');
  assert.equal(snapGap(15), '16');
  assert.equal(snapFitRem(13), '12');
  assert.deepEqual(normalizeGridRatio([0, 40, 2, 1, 9]), [1, 12, 2, 1]);

  const goodTree: LayoutNode = {
    type: 'container',
    size: 'full',
    children: [
      {
        type: 'grid',
        ratio: [7, 5],
        children: [
          { type: 'widget', widgetId: 'w1' },
          { type: 'widget', widgetId: 'w2' },
        ],
      },
    ],
  };
  assert.equal(validateLayoutTree(goodTree, ['w1', 'w2']).length, 0);

  const badTree: LayoutNode = {
    type: 'grid',
    cols: 2,
    ratio: [7, 5],
    children: [
      { type: 'widget', widgetId: 'w1' },
      { type: 'widget', widgetId: 'ghost' },
    ],
  };
  const diags = validateLayoutTree(badTree, ['w1', 'orphan']);
  assert.ok(diags.some((d) => d.rule === 'grid-single-mode'));
  assert.ok(diags.some((d) => d.rule === 'layout-unknown-widget'));
  assert.ok(diags.some((d) => d.rule === 'layout-orphaned-widget'));
});

test('Icons & Flags/Phone E.164: zero-dep SVG registries & international phone splitting', () => {
  assert.ok(Object.keys(ICON_PATHS).length >= 50);
  assert.ok(resolveIconMarkup('shield-check').includes('<path'));
  assert.equal(resolveIconMarkup('non-existent'), ICON_PATHS.info);

  assert.ok(COUNTRIES.length >= 16);
  assert.equal(lookupCountry('ae')?.dialCode, '+971');
  assert.equal(lookupCountry('IN')?.name, 'India');
  assert.equal(formatPhoneE164('AE', '050 123 4567'), '+971501234567');
  assert.deepEqual(splitPhoneE164('+919820012345'), { countryCode: 'IN', national: '9820012345' });
  assert.deepEqual(splitPhoneE164('+971501234567'), { countryCode: 'AE', national: '501234567' });
});

test('Pure SVG Charts Engine: Cartesian, Donut, Funnel, Gauge, Sparkline, LTTB, Heatmap', () => {
  assert.equal(niceMaxValue(63), 100);
  const cart = computeCartesianChart(
    [{ m: 'Jan', clicks: 12, reports: 48 }, { m: 'Feb', clicks: 8, reports: 62 }],
    'm',
    [{ key: 'clicks', label: 'Clicks' }, { key: 'reports', label: 'Reports' }],
  );
  assert.equal(cart.series.length, 2);
  assert.ok(cart.series[0]!.linePath.startsWith('M '));
  assert.ok(cart.series[0]!.areaPath.endsWith('Z'));
  assert.equal(cart.series[1]!.bars.length, 2);

  const hidden = computeCartesianChart(
    [{ m: 'Jan', clicks: 12, reports: 48 }],
    'm',
    [{ key: 'clicks', label: 'Clicks' }, { key: 'reports', label: 'Reports' }],
    ['clicks'],
  );
  assert.equal(hidden.series.length, 1);

  const donut = computeDonutSlices([{ k: 'A', v: 30 }, { k: 'B', v: 70 }], 'k', 'v');
  assert.equal(donut.total, 100);
  assert.equal(donut.slices[1]!.percent, 70);

  const funnel = computeFunnelStages([{ s: 'Delivered', c: 1000 }, { s: 'Opened', c: 600 }, { s: 'Clicked', c: 100 }, { s: 'Reported', c: 700 }], 's', 'c');
  assert.equal(funnel.length, 4);
  assert.equal(funnel[2]!.percentOfFirst, 10);
  assert.equal(funnel[3]!.detached, true);
  assert.ok(funnel[0]!.path.startsWith('M '));

  const gauge = computeGaugeGeometry(75, 0, 100);
  assert.equal(gauge.ratio, 0.75);
  assert.equal(gauge.ticks.length, 21);
  assert.ok(gauge.arcPath.startsWith('M '));
  assert.ok(gauge.outerRingPath.startsWith('M '));

  const spark = computeSparklineGeometry([10, 20, 15, 30]);
  assert.ok(spark.linePath.startsWith('M '));
  assert.ok(spark.linePath.includes(' C '));

  const dense = Array.from({ length: 100 }, (_, i) => ({ x: i, y: Math.sin(i) * 50 + 50 }));
  assert.equal(lttbDownsample(dense, 'y', 20).length, 20);

  const hm = quantizeHeatmapCells([{ date: '2026-11-01', count: 0 }, { date: '2026-11-02', count: 10 }]);
  assert.equal(hm[0]!.level, 0);
  assert.equal(hm[1]!.level, 4);
});

test('Sortable Engine & Flow DAG Engine: Kanban WIP limit enforcement + cubic-bezier edges', () => {
  const cols: SortableColumn[] = [
    { id: 'c1', title: 'Todo', items: [{ id: 'i1', title: 'Task 1' }, { id: 'i2', title: 'Task 2' }] },
    { id: 'c2', title: 'Active', maxItems: 1, items: [{ id: 'i3', title: 'Task 3' }] },
  ];
  const denied = moveSortableItem(cols, 'i1', 'c2');
  assert.equal(denied.ok, false);
  if (!denied.ok) assert.ok(denied.reason.includes('WIP limit'));

  const ok = moveSortableItem(cols, 'i3', 'c1');
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.columns[0]!.items.length, 3);

  const edges = computeFlowEdges(
    [
      { id: 'a', label: 'Start', kind: 'trigger', x: 10, y: 20 },
      { id: 'b', label: 'End', kind: 'action', x: 300, y: 80 },
    ],
    [{ id: 'e1', from: 'a', to: 'b', label: 'Yes' }],
  );
  assert.equal(edges.length, 1);
  assert.ok(edges[0]!.path.includes(' C '));
  assert.equal(edges[0]!.label, 'Yes');
});

test('QR Code Engine: ISO/IEC 18004 Reed-Solomon matrix sizing & finder patterns', () => {
  const v1 = encodeQrMatrix('HELLO');
  assert.equal(v1.version, 1);
  assert.equal(v1.size, 21);
  assert.equal(v1.modules[0]![0], true);
  assert.equal(v1.modules[3]![3], true);
  assert.equal(v1.modules[0]![20], true);
  assert.equal(v1.modules[20]![0], true);

  const longer = encodeQrMatrix('https://portal.ae.uiforge.dev/verify/q4-drill-campaign-2026');
  assert.ok(longer.version >= 3 && longer.size >= 29);
});

test('Safe Markdown AST: parses headings, GFM tables, lists & blocks javascript: XSS URLs', () => {
  assert.equal(sanitizeMarkdownUrl('https://uiforge.dev'), 'https://uiforge.dev');
  assert.equal(sanitizeMarkdownUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeMarkdownUrl('data:text/html,<script>x</script>'), null);

  const ast = parseMarkdown('## Title\n\n- **Bold** and [Evil](javascript:alert(1)) and [Safe](https://uiforge.dev)\n\n| A | B |\n|---|---|\n| 1 | 2 |');
  assert.equal(ast[0]!.type, 'heading');
  assert.equal(ast[1]!.type, 'list');
  assert.equal(ast[2]!.type, 'table');
  const listInlines = ast[1]!.type === 'list' ? ast[1]!.items[0]! : [];
  assert.ok(!listInlines.some((n) => n.type === 'link' && n.href.includes('javascript:')));
  assert.ok(listInlines.some((n) => n.type === 'link' && n.href === 'https://uiforge.dev'));
});

test('Geo Map, Audio Waveform, Org Tree & Image Cropper Engines', () => {
  const geo = quantizeGeoRegions([{ code: 'AE', value: 100 }, { code: 'GB', value: 25 }]);
  assert.ok(geo.length >= 170, `Expected >= 170 Natural Earth countries, got ${geo.length}`);
  assert.equal(geo.find((r) => r.code === 'AE')!.level, 4);
  assert.equal(geo.find((r) => r.code === 'GB')!.level, 1);

  assert.equal(formatCallDuration(75), '01:15');
  const bars = computeWaveformBars(2, true, false, 16);
  assert.equal(bars.length, 16);
  assert.ok(bars.some((b) => b > 20));
  assert.ok(computeWaveformBars(2, true, true, 8).every((b) => b === 12));

  const root = {
    id: 'ceo',
    name: 'CEO',
    role: 'CISO',
    department: 'Exec',
    riskScore: 20,
    children: [
      { id: 'vp1', name: 'VP 1', role: 'VP', department: 'Fin', riskScore: 50 },
      { id: 'vp2', name: 'VP 2', role: 'VP', department: 'Eng', riskScore: 15 },
    ],
  };
  const openTree = computeOrgTreeLayout(root);
  assert.equal(openTree.nodes.length, 3);
  assert.equal(openTree.edges.length, 2);
  const collapsedTree = computeOrgTreeLayout(root, ['ceo']);
  assert.equal(collapsedTree.nodes.length, 1);
  assert.equal(collapsedTree.edges.length, 0);

  const clamped = clampCropTransform({ zoom: 5, offsetX: 999, offsetY: -999 }, 240);
  assert.equal(clamped.zoom, 3);
  assert.equal(clamped.offsetX, 240);
  assert.equal(clamped.offsetY, -240);
  const rect = computeCropSourceRect(400, 400, 240, { zoom: 2, offsetX: 0, offsetY: 0 });
  assert.equal(rect.sw, 200);
  assert.equal(rect.sx, 100);

  // Floating position engine: bottom-edge flip + mobile viewport clamp + RTL mirror
  const flipped = computeFloatingPosition(
    { top: 760, left: 320, right: 360, bottom: 792, width: 40, height: 32 },
    { width: 220, height: 180 },
    { width: 390, height: 844 },
    { align: 'end' },
  );
  assert.equal(flipped.placement, 'top');
  assert.ok(flipped.left >= 8 && flipped.left + 220 <= 382);
  assert.ok(flipped.top >= 8 && flipped.top < 760);
});

test('Protocol Vocab v5: UiNode schema, gRPC validation, lossless downgrade & $state/$data bindings', () => {
  assert.equal(DSL_VOCAB_VERSION, 5);
  assert.equal(UI_NODE_VOCAB_VERSION, 5);

  // gRPC-Web region missing service/rpcMethod must fail semantic validation
  const badGrpc = UiNodeSchema.parse({
    t: 'region',
    id: 'bad-grpc',
    protocol: 'grpc-web',
    endpoint: '/grpc/test',
    queryKey: ['grpc', 'test'],
    child: { t: 'text', value: 'ok' },
  });
  assert.ok(validateUiNodeTree(badGrpc).some((d) => d.rule === 'grpc-requires-service-method'));

  // Lossless downgrade: gauge (v3) -> progress on v1 client, unknown -> alt
  const dg = downgradeUiNode({ t: 'gauge', value: 78, label: 'SLA' }, 1);
  assert.equal(dg.t, 'progress');
  const du = downgradeUiNode({ t: 'unknown', kind: 'future-3d', alt: { t: 'badge', text: 'Safe Fallback', tone: 'good' } }, 5);
  assert.equal(du.t, 'badge');

  // Binding resolution + region collection
  assert.equal(resolveTemplate('Active: {{$state.sev}} ($data.count)', { state: { sev: 'critical' }, data: { count: 4 } }), 'Active: critical ($data.count)');
  assert.equal(resolveTemplate('$data.count', { state: {}, data: { count: 42 } }), '42');
  const regions = collectUiRegions({
    t: 'stack',
    children: [
      { t: 'region', id: 'r1', protocol: 'grpc-web', service: 'hf.v1.Act', rpcMethod: 'List', endpoint: '/grpc/list', queryKey: ['a'], child: { t: 'text', value: 'x' } },
      { t: 'region', id: 'r2', protocol: 'navree-native', endpoint: '/_navree/native/x', queryKey: ['b'], mode: 'server-tree' },
    ],
  });
  assert.equal(regions.length, 2);

  const page = PageSpecSchema.parse({
    id: 'test-v4',
    route: '/test-v4',
    title: 'Test V4',
    widgets: [
      { id: 'ed', type: 'editor', skeleton: 'editor' },
      {
        id: 'kb',
        type: 'kanban',
        skeleton: 'kanban',
        moveEndpoint: '/v1/studio/kanban/move',
        dataSource: { endpoint: '/v1/studio/kanban', queryKey: ['studio', 'kanban'] },
      },
      {
        id: 'chat',
        type: 'ai-chat',
        skeleton: 'ai-chat',
        streamEndpoint: '/v1/studio/ai-chat',
      },
      {
        id: 'bad-slider-form',
        type: 'form',
        skeleton: 'form',
        mutation: { endpoint: '/v1/test' },
        sections: [
          {
            id: 's1',
            title: 'Sec',
            fields: [{ name: 'days', label: 'Days', control: 'slider', min: 100, max: 50 }],
          },
        ],
      },
    ],
  });
  assert.equal(checkWidgetCompatibility(page.widgets[0]!, 1).supported, false);
  assert.equal(checkWidgetCompatibility(page.widgets[0]!, 2).supported, true);
  assert.equal(checkWidgetCompatibility(page.widgets[1]!, 2).supported, false);
  assert.equal(checkWidgetCompatibility(page.widgets[1]!, 3).supported, true);
  assert.equal(checkWidgetCompatibility(page.widgets[2]!, 3).supported, false);
  assert.equal(checkWidgetCompatibility(page.widgets[2]!, 3).fallbackKind, 'custom-slot');
  assert.equal(checkWidgetCompatibility(page.widgets[2]!, 4).supported, true);

  const diags = validatePageSemantics(page);
  assert.ok(diags.some((d) => d.rule === 'valid-slider-bounds'));
});

test('Adversarial Input Security & 10-Tier Governance: XSS, __proto__, oversized payload, deep JSON, cycles & circular modules', () => {
  // 1. Oversized payload (413)
  assert.throws(
    () => parseSafeJsonPayload(`{"pad":"${'x'.repeat(70_000)}"}`),
    (err: unknown) => err instanceof InputSecurityError && err.httpStatus === 413 && err.code === 'PAYLOAD_TOO_LARGE',
  );
  // 2. Prototype pollution (400)
  assert.throws(
    () => parseSafeJsonPayload('{"__proto__":{"isAdmin":true}}'),
    (err: unknown) => err instanceof InputSecurityError && err.code === 'PROTOTYPE_POLLUTION_BLOCKED',
  );
  // 3. Deep JSON DoS bomb (400)
  let deep = '{"a":1}';
  for (let i = 0; i < 20; i += 1) deep = `{"n":${deep}}`;
  assert.throws(
    () => parseSafeJsonPayload(deep),
    (err: unknown) => err instanceof InputSecurityError && err.code === 'JSON_TOO_DEEP',
  );
  // 4. XSS / script / javascript: rejection vs legitimate Arabic/Hindi UTF-8 acceptance
  assert.throws(
    () => assertSafePlainText('<script>alert(1)</script>', 'fullName'),
    (err: unknown) => err instanceof InputSecurityError && err.code === 'UNSAFE_INPUT',
  );
  assert.throws(
    () => assertSafePlainText('javascript:alert(1)', 'fullName'),
    (err: unknown) => err instanceof InputSecurityError && err.code === 'UNSAFE_INPUT',
  );
  assert.equal(assertSafePlainText('أمينة المنصوري · प्रिया', 'fullName'), 'أمينة المنصوري · प्रिया');

  // 5. BE-7 bounded pagination + INV-REC-03 manager cycle guard
  assert.equal(assertBoundedPageSize(50), 50);
  assert.throws(
    () => assertBoundedPageSize(500),
    (err: unknown) => err instanceof InputSecurityError && err.code === 'INVALID_ARGUMENT',
  );
  const managers = new Map<string, string | null>([['ceo', null], ['vp', 'ceo'], ['lead', 'vp']]);
  assert.throws(
    () => assertNoHierarchyCycle(managers, 'ceo', 'lead'),
    (err: unknown) => err instanceof InputSecurityError && err.code === 'MANAGER_CYCLE',
  );

  // 6. Governance validator catches circular modules, hierarchy inversion & missing mustReject coverage
  const govViolations = validateGovernanceSpecs({
    scaling: {
      scalingVersion: '5.0.0',
      inputCeilings: { maxJsonBodyBytes: 65536, maxMultipartUploadBytes: 10485760, maxJsonNestingDepth: 16, maxStringFieldChars: 4000, maxListPageSize: 100, maxBulkIdsPerRequest: 500, blockPrototypePollutionKeys: ['__proto__'], blockScriptPatternsInPlainText: true },
      scalingTiers: [{ tier: 'T1', usersRange: '1-10k', rowsPerTable: '<100k', databaseStrategy: 'pg', paginationStrategy: 'cursor', cacheStrategy: 'redis', workerTopology: 'queue' }],
      workerSelectionMatrix: [
        { executionClass: 'sync-http', whenToUse: 'a', forbidWhen: 'b', tenantIsolationRule: 'c', idempotencyRequired: true, maxDurationMs: 1000, retryPolicy: 'none' },
        { executionClass: 'async-queue', whenToUse: 'a', forbidWhen: 'b', tenantIsolationRule: 'c', idempotencyRequired: true, maxDurationMs: 1000, retryPolicy: '3x' },
        { executionClass: 'scheduled-cron', whenToUse: 'a', forbidWhen: 'b', tenantIsolationRule: 'c', idempotencyRequired: true, maxDurationMs: 1000, retryPolicy: '2x' },
        { executionClass: 'isolated-worker', whenToUse: 'a', forbidWhen: 'b', tenantIsolationRule: 'c', idempotencyRequired: true, maxDurationMs: 1000, retryPolicy: '2x' },
      ],
    },
    integrations: {
      integrationVersion: '5.0.0',
      hierarchyTiers: [{ tier: 0, name: 'K', description: 'K', modules: ['a'] }, { tier: 2, name: 'E', description: 'E', modules: ['b'] }],
      integrationLaws: { forbidCircularDependencies: true, forbidLowerTierImportingHigherTier: true, forbidDirectCrossModuleTableReads: true, requirePublicFacadeOrDomainEvent: true, requireTenantContextPropagation: true },
      publicFacades: [{ id: 'a.read', ownerModule: 'a', tier: 0, mode: 'sync-facade', description: 'd', inputContract: 'i', outputContract: 'o', allowedConsumers: ['b'] }],
      moduleDependencies: [
        { module: 'a', tier: 0, dependsOn: ['b'], consumesFacades: [], emitsEvents: [] },
        { module: 'b', tier: 2, dependsOn: ['a'], consumesFacades: ['a.read'], emitsEvents: [] },
      ],
    },
    contracts: [
      {
        domain: 'demo', version: '1.0.0', owner: 'team', tenantScoped: true,
        permissions: [{ id: 'demo:read', description: 'r' }],
        entities: { Demo: {} },
        businessInvariants: [{ id: 'INV-1', rule: 'r', onViolation: '400' }],
        operations: [{ id: 'demo.list', protocol: 'rest', endpoint: '/v1/demo', httpMethod: 'GET', output: {} }],
      },
    ],
    stories: [],
  });
  assert.ok(govViolations.some((v) => v.rule === 'integration-hierarchy-violation'));
  assert.ok(govViolations.some((v) => v.rule === 'integration-circular-dependency'));
  assert.ok(govViolations.some((v) => v.rule === 'stories-required-per-contract'));
});

console.log(`PASSED: ${passed}/${passed} deterministic L0 core transcripts.`);
