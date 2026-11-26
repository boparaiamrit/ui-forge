import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { startPocApiServer } from '../packages/poc-api-server/src/server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FORGE_ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

const OUT_DIR =
  process.env.VISUAL_PROOF_DIR ||
  path.join(FORGE_ROOT, 'generated/visual-proof');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

function serveBuiltApp(distDir: string, apiBaseUrl: string): Promise<{ server: http.Server; baseUrl: string }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url ?? '/').split('?')[0] ?? '/';
      let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }
      const ext = path.extname(filePath);
      if (ext === '.html') {
        const raw = fs.readFileSync(filePath, 'utf8');
        const injected = raw.replace(
          '</head>',
          `<script>window.__HF_API_URL__ = ${JSON.stringify(apiBaseUrl)};</script></head>`,
        );
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(injected);
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function captureTarget(browser: any, slug: 'react' | 'vue', baseUrl: string, fullSet: boolean) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1120 },
    deviceScaleFactor: 1.5,
  });
  const page = await context.newPage();

  const shot = async (name: string, fullPage = false) => {
    await page.waitForTimeout(220);
    const out = path.join(OUT_DIR, `${name}-${slug}.png`);
    await page.screenshot({ path: out, fullPage });
    console.log(`[visual-proof] saved ${path.basename(out)}`);
  };

  // 1. Executive Dashboard — Navree Composed LayoutTree + Pure SVG Line & Bar Charts + DataTable
  await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForSelector('svg[data-chart-svg="true"]');
  await page.waitForSelector('text=Q4 Microsoft 365 MFA Fatigue Drill');
  await shot('01-dashboard', false);

  if (fullSet) {
    // 2. Dashboard: Chart #1 isolated crash + Chart #2 toggled to accessible Data Table
    const trendBox = page.locator('[data-widget-id="risk-trend-chart"]');
    const deptBox = page.locator('[data-widget-id="department-risk-chart"]');
    await deptBox.getByRole('button', { name: 'Show data table' }).click();
    await deptBox.locator('table').waitFor();
    await trendBox.getByRole('button', { name: 'Simulate Crash' }).click();
    await trendBox.getByText('Isolated: risk-trend-chart').waitFor();
    await shot('02-crash-isolation-and-chart-table', false);
    await trendBox.getByRole('button', { name: 'Retry Widget' }).click();
    await deptBox.getByRole('button', { name: 'Show chart view' }).click();
    await trendBox.locator('svg[data-chart-svg="true"]').waitFor();
  }

  // 3. Campaign Detail — Navree SplitPane + Pure SVG Funnel Chart + Target Events
  await page.getByRole('button', { name: /Q4 Microsoft 365 MFA Fatigue Drill/i }).first().click();
  await page.waitForSelector('[data-slot="split-pane"][data-split-id="campaign-detail-split"]');
  await page.waitForSelector('[data-chart-type="funnel"] svg[data-chart-svg="true"]');
  await page.waitForSelector('text=Target Event Stream');
  await page.waitForSelector('text=Amina Al-Mansoori');
  await shot('03-splitpane-funnel', false);

  if (fullSet) {
    // 4. Campaigns DataTable + Real CalendarGrid DateRangePicker Popover
    await page.getByRole('button', { name: /Phishing Campaigns/i }).first().click();
    await page.waitForSelector('text=All Phishing Simulations');
    await page.locator('#filter-launchedRange').click();
    await page.waitForSelector('[role="grid"][aria-label="Calendar days"]');
    await shot('04-datatable-daterange', false);
    await page.keyboard.press('Escape');

    // 5. Zero-Dep DrawerShell + RemoteCombobox Open (Recommended + Server-Paged + Disabled Reason)
    await page.getByRole('button', { name: /Create Campaign/i }).click();
    await page.waitForSelector('text=Create Simulation Campaign');
    await page.locator('#field-sendingDomain').click();
    await page.waitForSelector('text=Server-paged (5/12)');
    await shot('05-drawer-remote-combobox', false);
    await page.keyboard.press('Escape');
    const closeBtn = page.getByRole('button', { name: 'Close drawer' });
    if (await closeBtn.isVisible().catch(() => false)) await closeBtn.click();
  }

  // 6. Studio — Real Vendored NodeEditor + Sandboxed Live Preview
  await page.getByRole('button', { name: /Wizard & Email Studio/i }).first().click();
  await page.waitForSelector('text=Guided Simulation Launch Wizard');
  await page.getByRole('tab', { name: /Email Lure Studio/i }).click();
  await page.waitForSelector('.ne-box .ne-element');
  await page.waitForSelector('iframe[sandbox=""]');
  await shot('06-studio-node-editor', false);

  if (fullSet) {
    // 7. Nested Boolean FilterRuleBuilder
    await page.getByRole('tab', { name: /Audience Rule Builder/i }).click();
    await page.waitForSelector('[data-filter-rule-builder="true"]');
    await page.getByRole('button', { name: /Add Condition/i }).first().click();
    await page.getByRole('button', { name: /Add Group/i }).first().click();
    await page.waitForSelector('text=3 condition(s)');
    await shot('07-studio-rule-builder', false);

    // 8. Template Library Gallery + Zero-Dep ModalDialog Sandboxed Preview
    await page.getByRole('tab', { name: /Template Library/i }).click();
    await page.waitForSelector('text=Microsoft 365 MFA Prompt');
    await page.getByRole('button', { name: /Preview Lure/i }).first().click();
    await page.locator('[role="dialog"] iframe[sandbox=""]').waitFor();
    await shot('08-studio-gallery-modal', false);
    await page.getByRole('button', { name: 'Close Preview' }).click();
  }

  // 9. Workspace Controls — Edit-Prefill + PhoneInput (Inline SVG Flag +971 dropdown open) + Color/Date/Time/Slider/OTP/Password
  await page.getByRole('tab', { name: /Workspace Controls/i }).click();
  await page.waitForSelector('text=Workspace Security & Delivery Controls');
  await page.waitForSelector('[data-slot="flag"][data-country="AE"] svg');
  await page.getByRole('button', { name: 'Country dial code' }).click();
  await page.waitForSelector('[role="listbox"][aria-label="Countries"]');
  await shot('09-controls-phone-flags', true);
  await page.keyboard.press('Escape');

  // 10. Zero-Dep KanbanWidget — Card Move + Live HTTP 409 WIP Limit Banner
  await page.getByRole('tab', { name: /Scenario Board/i }).click();
  await page.waitForSelector('[data-sortable-board="true"]');
  await page.getByRole('button', { name: 'Move Investigate BEC Wire Spoof to In Progress (WIP 2)' }).click();
  await page.locator('[data-kanban-col="col-active"] [data-kanban-item="tkt-1"]').waitFor();
  await page.getByRole('button', { name: 'Move Review Q4 MFA Lure Copy to In Progress (WIP 2)' }).click();
  await page.waitForSelector('[data-kanban-wip-warning="true"]');
  await shot('10-studio-kanban-wip', false);
  await page.getByRole('button', { name: 'Move Investigate BEC Wire Spoof to Triage Queue' }).click();
  await page.locator('[data-kanban-col="col-triage"] [data-kanban-item="tkt-1"]').waitFor();
  // Dismiss toasts so subsequent Flow & Telemetry screenshots stay clean
  while (await page.getByRole('button', { name: 'Dismiss notification' }).first().isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'Dismiss notification' }).first().click();
  }

  // 11. Zero-Dep FlowWidget — Pure SVG Cubic-Bezier DAG + Live Node Inspector
  await page.getByRole('tab', { name: /Playbook Flow/i }).click();
  await page.waitForSelector('[data-flow-canvas="true"]');
  await page.locator('[data-flow-node-id="n-jit"]').click();
  await shot('11-studio-flow-dag', false);

  // 12. Zero-Dep TelemetryWidget — Gauge, Sparklines, Meter, 5 Inline SVG Flags, 28d Heatmap, Timeline
  await page.getByRole('tab', { name: /Telemetry Deck/i }).click();
  await page.waitForSelector('[data-telemetry-widget="true"]');
  await page.waitForSelector('[data-slot="gauge"]');
  await shot('12-studio-telemetry-deck', false);

  if (fullSet) {
    // 13. Dark Navree Emerald Theme + Live ThemeCustomizer Modal
    await page.getByRole('button', { name: /Executive Risk Dashboard/i }).first().click();
    await page.waitForSelector('svg[data-chart-svg="true"]');
    await page.getByRole('button', { name: /Toggle theme/i }).click();
    await page.getByRole('button', { name: /Customize theme/i }).click();
    await page.waitForSelector('text=Theme & Token Engine');
    await page.locator('[data-theme-preset-btn="navree-emerald"]').click();
    await shot('13-dark-emerald-theme', false);
    await page.getByRole('button', { name: 'Reset Defaults' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
  }

  // 14. Full Arabic RTL (dir="rtl") + <UserText> <bdi>
  await page.getByRole('button', { name: /Recipients Directory/i }).first().click();
  await page.waitForSelector('text=Amina Al-Mansoori');
  await page.getByLabel('Interface Language').click();
  await page.getByRole('option', { name: /AR \(RTL\)/i }).click();
  await page.waitForSelector('[dir="rtl"]');
  await page.waitForSelector('text=دليل المستلمين');
  await shot('14-arabic-rtl', false);

  // Switch back to EN for Domain & Media Lab screenshots
  await page.getByLabel('Interface Language').click();
  await page.getByRole('option', { name: /^EN$/i }).click();
  await page.waitForSelector('text=Recipients Directory');

  // 15. Domain & Media Lab — QR Code SVG + Safe GFM Markdown + Brand Cropper Preview + Policy/Cert DocumentViewer
  await page.getByRole('button', { name: /Domain & Media Lab/i }).first().click();
  await page.waitForSelector('[data-media-tools-widget="true"]');
  await page.waitForSelector('[data-slot="qr-code"] svg');
  await page.waitForSelector('[data-slot="document-viewer"] iframe[sandbox=""]');
  await shot('15-domain-qr-md-doc', false);

  if (fullSet) {
    // 16. Zero-Dep Brand Logo ImageCropDialog Open
    await page.getByRole('button', { name: /Open Image Cropper/i }).click();
    await page.waitForSelector('[data-slot="image-crop-dialog"]');
    await shot('16-domain-image-cropper', false);
    await page.getByRole('button', { name: 'Apply Crop' }).click();
    while (await page.getByRole('button', { name: 'Dismiss notification' }).first().isVisible().catch(() => false)) {
      await page.getByRole('button', { name: 'Dismiss notification' }).first().click();
    }
  }

  // 17. Live SSE AI Security Assistant + Tool Card + GFM Markdown Table
  await page.getByRole('tab', { name: /AI Security Assistant/i }).click();
  await page.waitForSelector('[data-slot="chat-thread"]');
  await page.getByRole('button', { name: /Which department has the highest phishing click risk/i }).click();
  await page.waitForSelector('[data-chat-tool="query_workspace_risk"]');
  await page.locator('[data-slot="chat-thread"] table').waitFor();
  await shot('17-domain-ai-chat-sse', false);

  // 18. Zero-Dep Choropleth World Geo Risk Map + Inline Flag Callout
  await page.getByRole('tab', { name: /Global Geo Risk Map/i }).click();
  await page.waitForSelector('svg[data-world-map-svg="true"]');
  await page.locator('[data-geo-region="AE"]').click();
  await shot('18-domain-world-map', false);

  // 19. Zero-Dep Voice & Vishing Console + Live SVG AudioWaveform + Red-Flag Transcript
  await page.getByRole('tab', { name: /Voice & Vishing Lab/i }).click();
  await page.waitForSelector('[data-slot="audio-waveform"]');
  await page.getByRole('button', { name: /Start Voice Drill/i }).click();
  await page.waitForSelector('text=Coaching Flag');
  await shot('19-domain-voice-console', false);
  await page.getByRole('button', { name: /End Call/i }).click();

  // 20. Zero-Dep Org-Chart Hierarchy Tree + Risk Inspector
  await page.getByRole('tab', { name: /Org-Chart Hierarchy/i }).click();
  await page.waitForSelector('[data-slot="org-chart"]');
  await page.locator('[data-org-node-id="org-fin"]').click();
  await page.waitForSelector('[data-org-inspector="true"]');
  await shot('20-domain-org-chart', false);

  if (fullSet) {
    // 21-23. War-Room 390x844 Mobile Responsive Proof (Natural Earth Map, Table+Portaled Menu, NodeEditor)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('tab', { name: /Global Geo Risk Map/i }).click();
    await page.waitForSelector('svg[data-world-map-svg="true"]');
    await shot('21-mobile-natural-earth-390', false);

    await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('dialog', { name: 'Mobile Navigation' }).getByRole('button', { name: /Recipients Directory/i }).click();
    await page.waitForSelector('[data-slot="table-scroll"]');
    const rowMenuBtn = page.locator('button[aria-label^="Row actions for"]').first();
    await rowMenuBtn.scrollIntoViewIfNeeded();
    await rowMenuBtn.click();
    await page.getByRole('menu').waitFor();
    await shot('22-mobile-table-portal-390', false);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('dialog', { name: 'Mobile Navigation' }).getByRole('button', { name: /Wizard & Email Studio/i }).click();
    await page.getByRole('tab', { name: /Email Lure Studio/i }).click();
    await page.waitForSelector('.ne-element');
    await shot('23-mobile-editor-390', false);
    await page.setViewportSize({ width: 1440, height: 1120 });
  }

  // 24. UI Forge v5: 100%-JSON Ribbon + gRPC-Web ActivityFeed + Server-Authored Navree Native Brief
  await page.getByRole('button', { name: /Ribbon & Activity App/i }).first().click();
  await page.waitForSelector('[data-slot="ribbon"]');
  await page.locator('[data-slot="activity-feed"]:visible').waitFor();
  await page.locator('[data-ui-region="reg-native-brief"]:visible [data-slot="qr-code"] svg').waitFor();
  await shot('24-v5-ribbon-activity-json', false);

  if (fullSet) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    await shot('25-mobile-ribbon-activity-390', false);
    await page.setViewportSize({ width: 1440, height: 1120 });
  }

  // 26. Full UI Forge Recipients Module — Alert, Popover, HoverCard, DropZone, Keyset InfiniteScroll, gRPC ML & 240° Precision Gauge
  await page.getByRole('button', { name: /Recipients Directory/i }).first().click();
  await page.getByRole('tab', { name: /Import, ML Risk & Audit/i }).click();
  await page.waitForSelector('[data-slot="drop-zone"]');
  await page.waitForSelector('[data-slot="infinite-scroll"] [data-feed-row]');
  await page.waitForSelector('[data-slot="gauge"]');
  await page.getByRole('button', { name: /ML Risk Formula/i }).click();
  await page.waitForSelector('[data-slot="popover-content"]');
  await shot('26-recipients-ml-dropzone-infinite', false);
  await page.keyboard.press('Escape');

  await context.close();
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const api = await startPocApiServer(0);
  const reactSrv = await serveBuiltApp(path.join(FORGE_ROOT, 'targets/react-app/dist'), api.baseUrl);
  const vueSrv = await serveBuiltApp(path.join(FORGE_ROOT, 'targets/vue-app/dist'), api.baseUrl);

  const pwPath = require.resolve('playwright', {
    paths: [
      path.resolve(FORGE_ROOT, '../apps/web/node_modules'),
      path.resolve(FORGE_ROOT, '../../../apps/web/node_modules'),
    ],
  });
  const { chromium } = require(pwPath);

  let browser: any;
  for (const channel of ['chrome', 'msedge']) {
    try {
      browser = await chromium.launch({ channel });
      break;
    } catch {}
  }
  if (!browser) throw new Error('No local Chrome/Edge browser found.');

  try {
    await captureTarget(browser, 'react', reactSrv.baseUrl, true);
    await captureTarget(browser, 'vue', vueSrv.baseUrl, false);
    const files = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.png')).sort();
    console.log(`\n[visual-proof] Captured ${files.length} screenshots -> ${OUT_DIR}`);
  } finally {
    await browser.close();
    reactSrv.server.close();
    vueSrv.server.close();
    await api.close();
  }
}

void main();
