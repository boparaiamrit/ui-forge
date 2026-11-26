import http from 'node:http';
import {
  assertBoundedPageSize,
  assertSafePlainText,
  getPermissionSnapshot,
  InputSecurityError,
  parseSafeJsonPayload,
  type RemoteOption,
  type RoleProfile,
} from '@ui-forge/contracts';
import { ActivityRepository } from './modules/activity/activity.repository';
import { ActivityService } from './modules/activity/activity.service';
import { handleActivityRoute } from './modules/activity/activity.transport';
import { RecipientsRepository } from './modules/recipients/recipients.repository';
import { RecipientsService } from './modules/recipients/recipients.service';
import { handleRecipientsExtendedRoute } from './modules/recipients/recipients.transport';

/**
 * Local NestJS-Compatible UI Forge PoC HTTP Server
 *
 * Implements REAL HTTP edge cases to prove feasibility end-to-end:
 *  - Bearer token check -> 401 when expired -> POST /v1/auth/token/refresh
 *  - Simulated 429 `Retry-After` on first refresh call -> retries cleanly without logging out!
 *  - Workspace tenant scoping via `x-workspace-id`
 *  - RBAC enforcement via `x-role-profile` (`admin` | `analyst` | `locked`)
 *  - Server 400 structured `fieldErrors` mapping (e.g. duplicate campaign name)
 *  - Server-paginated RemoteCombobox (`page`, `pageSize`, `q`, `resolve`, `recommended`, `disabledReason`)
 *  - Multipart file upload (`/v1/uploads`)
 */

export interface PocServerHandle {
  server: http.Server;
  port: number;
  baseUrl: string;
  stats: {
    auth401Count: number;
    refresh429Count: number;
    refreshOkCount: number;
    uploadCount: number;
    deleteCount: number;
    grpcCalls: number;
    navreeApiCalls: number;
    navreeNativeCalls: number;
  };
  close: () => Promise<void>;
}

const DOMAINS: RemoteOption[] = [
  { value: 'auth-notice.uiforge-sim.ae', label: 'auth-notice.uiforge-sim.ae', badge: 'Verified DKIM', description: 'UAE primary simulation pool' },
  { value: 'hr-benefits.uiforge-sim.ae', label: 'hr-benefits.uiforge-sim.ae', badge: 'Verified DKIM', description: 'HR & payroll templates' },
  { value: 'docs-share.uiforge-sim.ai', label: 'docs-share.uiforge-sim.ai', badge: 'Verified DKIM', description: 'SharePoint / Drive lures' },
  { value: 'netsec.uiforge-sim.ai', label: 'netsec.uiforge-sim.ai', badge: 'Verified DKIM', description: 'IT / VPN security notices' },
  { value: 'billing-verify.uiforge-sim.ae', label: 'billing-verify.uiforge-sim.ae', badge: 'Warming', description: 'Finance BEC scenarios', disabled: true, disabledReason: 'DKIM warmup in progress (48h left)' },
  { value: 'collab-mail.uiforge-sim.ai', label: 'collab-mail.uiforge-sim.ai', badge: 'Verified DKIM', description: 'Teams & Slack notifications' },
  { value: 'sso-check.uiforge-sim.ai', label: 'sso-check.uiforge-sim.ai', badge: 'Verified DKIM', description: 'OAuth / SSO audits' },
  { value: 'track-alert.uiforge-sim.io', label: 'track-alert.uiforge-sim.io', badge: 'SMS Ready', description: 'Courier smishing pool' },
  { value: 'voice-ops.uiforge-sim.ae', label: 'voice-ops.uiforge-sim.ae', badge: 'LiveKit SIP', description: 'Vishing voice line' },
  { value: 'portal-update.uiforge-sim.ae', label: 'portal-update.uiforge-sim.ae', badge: 'Verified DKIM', description: 'Employee portal drills' },
  { value: 'cloud-billing.uiforge-sim.ai', label: 'cloud-billing.uiforge-sim.ai', badge: 'Verified DKIM', description: 'Cloud billing alerts' },
  { value: 'travel-desk.uiforge-sim.ae', label: 'travel-desk.uiforge-sim.ae', badge: 'Verified DKIM', description: 'Corporate travel lures' },
];

const GROUPS: RemoteOption[] = [
  { value: 'grp-finance', label: 'Finance & Treasury', badge: '412 users', description: 'High wire-fraud exposure' },
  { value: 'grp-engineering', label: 'Platform Engineering', badge: '680 users', description: 'Privileged cloud access' },
  { value: 'grp-operations', label: 'Branch Operations', badge: '540 users', description: 'Frontline staff' },
  { value: 'grp-leadership', label: 'Executive Board', badge: '48 users', description: 'VIP BEC targets' },
  { value: 'grp-sales', label: 'Enterprise Sales', badge: '390 users', description: 'External email heavy' },
  { value: 'grp-hr', label: 'People & Talent', badge: '95 users', description: 'Resume & attachment handlers' },
  { value: 'grp-legal', label: 'Legal & Compliance', badge: '64 users', description: 'Contract & regulatory data' },
  { value: 'grp-contractors', label: 'External Contractors', badge: '230 users', description: 'Third-party mailboxes', disabled: true, disabledReason: 'Excluded by tenant legal policy' },
];

const TAGS: RemoteOption[] = [
  { value: 'vip', label: 'vip', badge: '48' },
  { value: 'executive', label: 'executive', badge: '62' },
  { value: 'needs-jit', label: 'needs-jit', badge: '143' },
  { value: 'champion', label: 'champion', badge: '215' },
  { value: 'mfa-trained', label: 'mfa-trained', badge: '890' },
  { value: 'new-hire', label: 'new-hire', badge: '74' },
  { value: 'wire-approver', label: 'wire-approver', badge: '31' },
  { value: 'esa-reporter', label: 'esa-reporter', badge: '418' },
];

const REMOTE_CATALOGS: Record<string, RemoteOption[]> = {
  '/v1/simulation-domains': DOMAINS,
  '/v1/recipient-groups': GROUPS,
  '/v1/tags': TAGS,
};

function readBody(req: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function parseBodySafe<T = Record<string, unknown>>(req: http.IncomingMessage): Promise<T> {
  const raw = (await readBody(req)).toString('utf8');
  return parseSafeJsonPayload<T>(raw);
}

function sendJson(res: http.ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string>) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, x-workspace-id, x-role-profile, x-idempotency-key, x-trace-id, x-grpc-web, x-grpc-service, x-grpc-method, x-navree-client, x-navree-operation, x-navree-native',
    'Access-Control-Expose-Headers': 'grpc-status, retry-after',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

export function startPocApiServer(port = 0): Promise<PocServerHandle> {
  const stats = { auth401Count: 0, refresh429Count: 0, refreshOkCount: 0, uploadCount: 0, deleteCount: 0, grpcCalls: 0, navreeApiCalls: 0, navreeNativeCalls: 0 };
  let simulatedRefresh429Armed = true;

  // 3-Layer Backend Reference Modules (`specs/modules/{activity,recipients}.module.yaml`)
  const activityRepo = new ActivityRepository();
  const activityService = new ActivityService(activityRepo);
  const recipientsRepo = new RecipientsRepository();
  const recipientsService = new RecipientsService(recipientsRepo);

  let kanbanColumns = [
    {
      id: 'col-triage',
      title: 'Triage Queue',
      items: [
        { id: 'tkt-1', title: 'Investigate BEC Wire Spoof', subtitle: 'Reported by Finance via ESA', badge: 'Critical', tone: 'danger', assignee: 'Amina Al-Mansoori' },
        { id: 'tkt-2', title: 'Review Q4 MFA Lure Copy', subtitle: 'NodeEditor Arabic RTL check', badge: 'Phishing', tone: 'primary', assignee: 'Rohan Kulkarni' },
      ],
    },
    {
      id: 'col-active',
      title: 'In Progress (WIP 2)',
      maxItems: 2,
      items: [
        { id: 'tkt-3', title: 'Approve UAE DKIM Pool', subtitle: 'auth-notice.uiforge-sim.ae', badge: 'Infra', tone: 'warn', assignee: 'Tariq Haddad' },
      ],
    },
    {
      id: 'col-done',
      title: 'Verified & Shipped',
      items: [
        { id: 'tkt-4', title: 'Enable JIT Coaching Auto-Enroll', subtitle: 'Completed across 1,240 users', badge: 'Done', tone: 'good', assignee: 'Sneha Verma' },
      ],
    },
  ];

  let campaigns: Record<string, unknown>[] = [
    { id: 'cmp-q4-mfa', workspaceId: 'ws-uae-bank', name: 'Q4 Microsoft 365 MFA Fatigue Drill', channel: 'email', status: 'running', sendingDomain: 'auth-notice.uiforge-sim.ae', targetGroup: 'grp-finance', targets: 1240, clickRate: 8.4, reportRate: 61.2, launchedAt: '2026-11-21T07:30:00Z', tags: ['mfa', 'executive'] },
    { id: 'cmp-payroll-qr', workspaceId: 'ws-uae-bank', name: 'Year-End Payroll Bonus QR Lure', channel: 'qr', status: 'running', sendingDomain: 'hr-benefits.uiforge-sim.ae', targetGroup: 'grp-engineering', targets: 860, clickRate: 11.9, reportRate: 48.5, launchedAt: '2026-11-19T10:15:00Z', tags: ['qr', 'hr'] },
    { id: 'cmp-courier-sms', workspaceId: 'ws-uae-bank', name: 'DHL Customs Fee Smishing Check', channel: 'smishing', status: 'completed', sendingDomain: 'track-alert.uiforge-sim.io', targetGroup: 'grp-operations', targets: 540, clickRate: 6.1, reportRate: 54.0, launchedAt: '2026-11-12T06:00:00Z', tags: ['smishing'] },
    { id: 'cmp-it-voice', workspaceId: 'ws-uae-bank', name: 'IT Helpdesk Password Reset Vishing', channel: 'vishing', status: 'scheduled', sendingDomain: 'voice-ops.uiforge-sim.ae', targetGroup: 'grp-finance', targets: 310, clickRate: 0, reportRate: 0, launchedAt: '2026-11-29T08:00:00Z', tags: ['vishing'] },
    { id: 'cmp-doc-share', workspaceId: 'ws-uae-bank', name: 'SharePoint Board Deck External Share', channel: 'email', status: 'completed', sendingDomain: 'docs-share.uiforge-sim.ai', targetGroup: 'grp-leadership', targets: 195, clickRate: 4.6, reportRate: 74.8, launchedAt: '2026-11-08T09:00:00Z', tags: ['bec', 'executive'] },
    { id: 'cmp-vpn-cert', workspaceId: 'ws-uae-bank', name: 'GlobalProtect VPN Certificate Expiry', channel: 'email', status: 'completed', sendingDomain: 'netsec.uiforge-sim.ai', targetGroup: 'grp-engineering', targets: 920, clickRate: 5.2, reportRate: 69.3, launchedAt: '2026-11-02T11:45:00Z', tags: ['vpn'] },
    { id: 'cmp-india-sso', workspaceId: 'ws-india-ops', name: 'Bengaluru SSO Password Expiry Drill', channel: 'email', status: 'running', sendingDomain: 'sso-check.uiforge-sim.ai', targetGroup: 'grp-engineering', targets: 490, clickRate: 5.9, reportRate: 71.0, launchedAt: '2026-11-23T06:15:00Z', tags: ['sso', 'india'] },
  ];

  let recipients: Record<string, unknown>[] = [
    { id: 'rec-01', workspaceId: 'ws-uae-bank', fullName: 'Amina Al-Mansoori', email: 'amina.mansoori@acme-bank.ae', department: 'Finance', groupId: 'grp-finance', groupName: 'Finance & Treasury', riskScore: 24, status: 'active', tags: ['vip', 'mfa-trained'], lastTrainedAt: '2026-11-18T08:00:00Z' },
    { id: 'rec-02', workspaceId: 'ws-uae-bank', fullName: 'Rohan Kulkarni', email: 'rohan.k@acme-bank.ae', department: 'Engineering', groupId: 'grp-engineering', groupName: 'Platform Engineering', riskScore: 18, status: 'active', tags: ['champion'], lastTrainedAt: '2026-11-22T12:30:00Z' },
    { id: 'rec-03', workspaceId: 'ws-uae-bank', fullName: 'Claire Dubois', email: 'claire.dubois@acme-bank.ae', department: 'Operations', groupId: 'grp-operations', groupName: 'Branch Operations', riskScore: 67, status: 'active', tags: ['needs-jit'], lastTrainedAt: '2026-10-15T14:00:00Z' },
    { id: 'rec-04', workspaceId: 'ws-uae-bank', fullName: 'Tariq Haddad', email: 'tariq.haddad@acme-bank.ae', department: 'Leadership', groupId: 'grp-leadership', groupName: 'Executive Board', riskScore: 31, status: 'active', tags: ['executive', 'bec-watch'], lastTrainedAt: '2026-11-10T09:00:00Z' },
    { id: 'rec-05', workspaceId: 'ws-uae-bank', fullName: 'Priya Nair', email: 'priya.nair@acme-bank.ae', department: 'Sales', groupId: 'grp-sales', groupName: 'Enterprise Sales', riskScore: 54, status: 'onboarding', tags: ['new-hire'], lastTrainedAt: '2026-11-20T06:45:00Z' },
    { id: 'rec-06', workspaceId: 'ws-india-ops', fullName: 'Ananya Deshmukh', email: 'ananya.d@security-ops.in', department: 'Engineering', groupId: 'grp-engineering', groupName: 'Platform Engineering', riskScore: 14, status: 'active', tags: ['champion', 'esa-reporter'], lastTrainedAt: '2026-11-24T08:00:00Z' },
  ];

  function filterAndPage(source: Record<string, unknown>[], url: URL, workspaceId: string) {
    let list = source.filter((r) => !r.workspaceId || r.workspaceId === workspaceId);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    if (search) list = list.filter((r) => JSON.stringify(r).toLowerCase().includes(search));

    const filtersRaw = url.searchParams.get('filters');
    if (filtersRaw) {
      const filters = JSON.parse(filtersRaw) as Record<string, string | string[]>;
      for (const [k, v] of Object.entries(filters)) {
        if (!v || v === 'all' || (Array.isArray(v) && v.length === 0)) continue;
        if (k === 'launchedRange' && typeof v === 'string' && v.includes('..')) {
          const [from, to] = v.split('..');
          list = list.filter((r) => {
            const iso = String(r.launchedAt ?? '').slice(0, 10);
            return (!from || iso >= from) && (!to || iso <= to);
          });
          continue;
        }
        list = list.filter((r) => {
          const fv = r[k];
          if (Array.isArray(v)) return Array.isArray(fv) ? v.some((x) => fv.includes(x)) : v.includes(String(fv ?? ''));
          if (Array.isArray(fv)) return fv.includes(v);
          return String(fv ?? '') === v;
        });
      }
    }

    const sortBy = url.searchParams.get('sortBy');
    const sortDir = url.searchParams.get('sortDir') === 'desc' ? -1 : 1;
    if (sortBy) {
      list.sort((a, b) => {
        const av = a[sortBy];
        const bv = b[sortBy];
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir;
        return String(av ?? '').localeCompare(String(bv ?? '')) * sortDir;
      });
    }

    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
    const pageSize = assertBoundedPageSize(Number(url.searchParams.get('pageSize') ?? 8));
    const start = (page - 1) * pageSize;
    const items = list.slice(start, start + pageSize);
    return { items, total: list.length, page, pageSize, hasMore: start + items.length < list.length };
  }

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      sendJson(res, 204, {});
      return;
    }

    try {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const pathname = url.pathname;
    const workspaceId = String(req.headers['x-workspace-id'] ?? 'ws-uae-bank');
    const role = (String(req.headers['x-role-profile'] ?? 'admin') as RoleProfile);

    // Public auth token refresh (proves single-flight + 429 Retry-After!)
    if (pathname === '/v1/auth/token/refresh' && req.method === 'POST') {
      if (simulatedRefresh429Armed) {
        simulatedRefresh429Armed = false;
        stats.refresh429Count += 1;
        sendJson(res, 429, { message: 'Throttled — retry after backoff' }, { 'Retry-After': '0.1' });
        return;
      }
      stats.refreshOkCount += 1;
      sendJson(res, 200, { accessToken: `hf-rotated-token-${stats.refreshOkCount}` });
      return;
    }

    // Auth guard: reject expired tokens with 401 so client proves automatic single-flight rotation
    const authHeader = String(req.headers['authorization'] ?? '');
    if (authHeader.includes('hf-expired-token')) {
      stats.auth401Count += 1;
      sendJson(res, 401, { message: 'Access token expired' });
      return;
    }

    if (pathname === '/v1/auth/permissions' && req.method === 'GET') {
      sendJson(res, 200, getPermissionSnapshot(role));
      return;
    }

    // Multipart upload endpoint
    if (pathname === '/v1/uploads' && req.method === 'POST') {
      const buf = await readBody(req);
      stats.uploadCount += 1;
      const match = buf.toString('latin1').match(/filename="([^"]+)"/);
      sendJson(res, 201, {
        fileId: `up-${stats.uploadCount}`,
        fileName: match?.[1] ?? 'attachment.bin',
        sizeBytes: buf.length,
      });
      return;
    }

    // RemoteCombobox paginated catalogs + resolveOption
    if (REMOTE_CATALOGS[pathname] && req.method === 'GET') {
      const catalog = REMOTE_CATALOGS[pathname]!;
      const resolveVal = url.searchParams.get('resolve');
      if (resolveVal) {
        sendJson(res, 200, { option: catalog.find((o) => o.value === resolveVal) ?? null });
        return;
      }
      const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
      const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
      const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') ?? 5));
      const filtered = q
        ? catalog.filter(
            (i) =>
              i.label.toLowerCase().includes(q) ||
              i.value.toLowerCase().includes(q) ||
              (i.description?.toLowerCase().includes(q) ?? false),
          )
        : catalog;
      const start = (page - 1) * pageSize;
      const options = filtered.slice(start, start + pageSize);
      const recommended = page === 1 && !q ? catalog.slice(0, 2) : [];
      sendJson(res, 200, { options, recommended, total: filtered.length, hasMore: start + options.length < filtered.length });
      return;
    }

    // Dashboard endpoints
    if (pathname === '/v1/dashboard/kpis' && req.method === 'GET') {
      const scoped = campaigns.filter((c) => c.workspaceId === workspaceId);
      const mult = workspaceId === 'ws-uae-bank' ? 1 : 0.72;
      sendJson(res, 200, {
        humanRiskScore: Math.round(31 * mult + 12),
        humanRiskDelta: '-6.4%',
        activeCampaigns: scoped.filter((c) => c.status === 'running').length,
        activeCampaignsDelta: '+2 this week',
        clickRate: workspaceId === 'ws-uae-bank' ? 7.2 : 5.9,
        clickRateDelta: '-1.9%',
        reportRate: workspaceId === 'ws-uae-bank' ? 63.8 : 71.0,
        reportRateDelta: '+8.1%',
      });
      return;
    }

    if (pathname === '/v1/dashboard/risk-trend' && req.method === 'GET') {
      sendJson(res, 200, [
        { month: 'Jun', clickRate: 14.2, reportRate: 41.0, riskScore: 58 },
        { month: 'Jul', clickRate: 12.8, reportRate: 46.5, riskScore: 53 },
        { month: 'Aug', clickRate: 10.9, reportRate: 51.2, riskScore: 47 },
        { month: 'Sep', clickRate: 9.6, reportRate: 56.8, riskScore: 42 },
        { month: 'Oct', clickRate: 8.1, reportRate: 60.4, riskScore: 37 },
        { month: 'Nov', clickRate: 7.2, reportRate: 63.8, riskScore: 33 },
      ]);
      return;
    }

    if (pathname === '/v1/dashboard/department-risk' && req.method === 'GET') {
      sendJson(res, 200, [
        { department: 'Finance', riskScore: 46, reported: 58 },
        { department: 'Operations', riskScore: 62, reported: 44 },
        { department: 'Sales', riskScore: 51, reported: 52 },
        { department: 'Engineering', riskScore: 22, reported: 79 },
        { department: 'Leadership', riskScore: 34, reported: 71 },
      ]);
      return;
    }

    if (pathname === '/v1/phishing/kpis' && req.method === 'GET') {
      const scoped = campaigns.filter((c) => c.workspaceId === workspaceId);
      sendJson(res, 200, {
        totalCampaigns: scoped.length,
        runningCampaigns: scoped.filter((c) => c.status === 'running').length,
        totalTargets: scoped.reduce((s, c) => s + Number(c.targets ?? 0), 0),
        avgReportRate: 60.9,
      });
      return;
    }

    if (pathname === '/v1/phishing/campaigns' && req.method === 'GET') {
      sendJson(res, 200, filterAndPage(campaigns, url, workspaceId));
      return;
    }

    if (pathname === '/v1/phishing/campaigns' && req.method === 'POST') {
      if (!getPermissionSnapshot(role).grants.includes('phishing:write')) {
        sendJson(res, 403, { code: 'PERMISSION_DENIED', message: 'Forbidden: requires phishing:write permission.' });
        return;
      }
      const payload = await parseBodySafe<Record<string, unknown>>(req);
      const name = assertSafePlainText(String(payload.name ?? ''), 'name', 200);
      if (name.toLowerCase().includes('duplicate') || campaigns.some((c) => String(c.name).toLowerCase() === name.toLowerCase())) {
        sendJson(res, 400, {
          message: 'Validation failed on server',
          fieldErrors: { name: 'Campaign name already exists in this workspace.' },
        });
        return;
      }
      const id = `cmp-${Date.now().toString(36)}`;
      const record = {
        id,
        workspaceId,
        name,
        channel: String(payload.channel ?? 'email'),
        status: Boolean(payload.launchImmediately) ? 'running' : 'scheduled',
        sendingDomain: String(payload.sendingDomain ?? 'auth-notice.uiforge-sim.ae'),
        targetGroup: String(payload.targetGroup ?? 'grp-finance'),
        targets: 320,
        clickRate: 0,
        reportRate: 0,
        launchedAt: new Date().toISOString(),
        tags: Array.isArray(payload.tags) ? payload.tags : ['spec-created'],
      };
      campaigns = [record, ...campaigns];
      sendJson(res, 201, { ok: true, id, message: `Campaign "${name}" created.` });
      return;
    }

    if (pathname === '/v1/phishing/campaigns/bulk-archive' && req.method === 'POST') {
      if (!getPermissionSnapshot(role).grants.includes('phishing:write')) {
        sendJson(res, 403, { code: 'PERMISSION_DENIED', message: 'Forbidden: requires phishing:write permission.' });
        return;
      }
      const payload = await parseBodySafe<{ ids?: string[] }>(req);
      const ids = payload.ids ?? [];
      campaigns = campaigns.map((c) => (ids.includes(String(c.id)) ? { ...c, status: 'completed' } : c));
      sendJson(res, 200, { ok: true, id: 'bulk', message: `Archived ${ids.length} campaign(s).` });
      return;
    }

    if (pathname.startsWith('/v1/phishing/campaigns/') && req.method === 'DELETE') {
      if (!getPermissionSnapshot(role).grants.includes('phishing:delete')) {
        sendJson(res, 403, { message: 'Forbidden: requires phishing:delete.' });
        return;
      }
      const id = pathname.split('/').pop() ?? '';
      campaigns = campaigns.filter((c) => c.id !== id);
      stats.deleteCount += 1;
      sendJson(res, 200, { ok: true, id, message: `Deleted campaign "${id}".` });
      return;
    }

    if (pathname === '/v1/phishing/campaign-detail' && req.method === 'GET') {
      const id = url.searchParams.get('id') ?? 'cmp-q4-mfa';
      const found = campaigns.find((c) => c.id === id) ?? campaigns[0]!;
      sendJson(res, 200, { ...found, dkimStatus: 'Verified (2048-bit)', deliveryLane: 'SES Simulation Pool (UAE)' });
      return;
    }

    if (pathname === '/v1/phishing/campaign-funnel' && req.method === 'GET') {
      sendJson(res, 200, [
        { stage: 'Delivered', count: 1240 },
        { stage: 'Opened', count: 842 },
        { stage: 'Clicked', count: 104 },
        { stage: 'Submitted', count: 29 },
        { stage: 'Reported (ESA)', count: 759 },
      ]);
      return;
    }

    if (pathname === '/v1/phishing/campaign-targets' && req.method === 'GET') {
      const scoped = recipients.filter((r) => r.workspaceId === workspaceId);
      const rows = scoped.map((r, i) => ({
        id: `act-${i + 1}`,
        workspaceId,
        recipientName: r.fullName,
        email: r.email,
        department: r.department,
        stage: (['reported', 'reported', 'clicked', 'opened', 'submitted', 'delivered'] as const)[i % 6]!,
        eventAt: r.lastTrainedAt,
      }));
      sendJson(res, 200, filterAndPage(rows, url, workspaceId));
      return;
    }

    if (pathname === '/v1/recipients' && req.method === 'GET') {
      sendJson(res, 200, filterAndPage(recipients, url, workspaceId));
      return;
    }

    if (pathname === '/v1/recipients' && req.method === 'POST') {
      if (!getPermissionSnapshot(role).grants.includes('recipients:write')) {
        sendJson(res, 403, { code: 'PERMISSION_DENIED', message: 'Forbidden: requires recipients:write permission.' });
        return;
      }
      const payload = await parseBodySafe<Record<string, unknown>>(req);
      const fullName = assertSafePlainText(String(payload.fullName ?? 'New Employee'), 'fullName', 160);
      const email = assertSafePlainText(String(payload.email ?? 'employee@acme-bank.ae'), 'email', 254);
      const department = assertSafePlainText(String(payload.department ?? 'Finance'), 'department', 120);
      const id = `rec-${Date.now().toString(36)}`;
      const groupId = String(payload.groupId ?? 'grp-finance');
      const gOpt = GROUPS.find((g) => g.value === groupId);
      recipients = [
        {
          id,
          workspaceId,
          fullName,
          email,
          department,
          groupId,
          groupName: gOpt?.label ?? groupId,
          riskScore: 28,
          status: String(payload.status ?? 'active'),
          tags: Array.isArray(payload.trainingTracks) ? payload.trainingTracks : ['onboarding'],
          lastTrainedAt: new Date().toISOString(),
        },
        ...recipients,
      ];
      sendJson(res, 201, { ok: true, id, message: `Recipient "${fullName}" added.` });
      return;
    }

    if (pathname === '/v1/recipients/bulk-suppress' && req.method === 'POST') {
      if (!getPermissionSnapshot(role).grants.includes('recipients:delete')) {
        sendJson(res, 403, { code: 'PERMISSION_DENIED', message: 'Forbidden: requires recipients:delete permission.' });
        return;
      }
      const payload = await parseBodySafe<{ ids?: string[] }>(req);
      const ids = payload.ids ?? [];
      recipients = recipients.map((r) => (ids.includes(String(r.id)) ? { ...r, status: 'suppressed' } : r));
      sendJson(res, 200, { ok: true, id: 'bulk', message: `Suppressed ${ids.length} recipient(s).` });
      return;
    }

    if (pathname === '/v1/studio/templates' && req.method === 'GET') {
      const templates: Record<string, unknown>[] = [
        {
          id: 'tpl-mfa-alert',
          title: 'Microsoft 365 MFA Prompt',
          category: 'Credential Capture',
          badge: 'Email',
          risk: 'High Risk',
          previewHtml: '<div style="font-family:sans-serif;padding:20px"><h2>Security Notice</h2><p>Unusual sign-in attempt detected from Dubai. Review your device activity.</p></div>',
        },
        {
          id: 'tpl-payroll-qr',
          title: 'Year-End Bonus QR Voucher',
          category: 'Quishing',
          badge: 'QR Code',
          risk: 'Medium Risk',
          previewHtml: '<div style="font-family:sans-serif;padding:20px"><h2>HR Payroll Update</h2><p>Scan the voucher code to confirm your Q4 compensation summary.</p></div>',
        },
        {
          id: 'tpl-wire-bec',
          title: 'Vendor IBAN Change Request',
          category: 'BEC / Wire Fraud',
          badge: 'Finance',
          risk: 'Critical Risk',
          previewHtml: '<div style="font-family:sans-serif;padding:20px"><h2>Urgent Beneficiary Update</h2><p>Please update remittance bank coordinates before cutoff at 16:00 GST.</p></div>',
        },
      ];
      sendJson(res, 200, filterAndPage(templates, url, workspaceId));
      return;
    }

    if (pathname === '/v1/studio/settings' && req.method === 'GET') {
      sendJson(res, 200, {
        brandName: workspaceId === 'ws-india-ops' ? 'Security India Security Hub' : 'Acme Bank Security Awareness',
        brandAccent: '#1d4ed8',
        contactPhone: workspaceId === 'ws-india-ops' ? '+919820012345' : '+971501234567',
        sendWindowStart: '09:30',
        reviewDate: '2026-12-01',
        retentionDays: 90,
        mfaVerificationCode: '482910',
        notifyChannels: ['email', 'teams'],
        adminSecret: 'RotateMe!2026',
      });
      return;
    }

    if (pathname === '/v1/studio/kanban' && req.method === 'GET') {
      sendJson(res, 200, { columns: kanbanColumns });
      return;
    }

    if (pathname === '/v1/studio/kanban/move' && req.method === 'POST') {
      const payload = JSON.parse((await readBody(req)).toString('utf8')) as {
        itemId?: string;
        toColumnId?: string;
      };
      const itemId = String(payload.itemId ?? '');
      const toColumnId = String(payload.toColumnId ?? '');
      let moving: (typeof kanbanColumns)[number]['items'][number] | null = null;
      for (const col of kanbanColumns) {
        const hit = col.items.find((i) => i.id === itemId);
        if (hit) moving = hit;
      }
      const target = kanbanColumns.find((c) => c.id === toColumnId);
      if (!moving || !target) {
        sendJson(res, 404, { message: 'Card or column not found.' });
        return;
      }
      if (target.maxItems && !target.items.some((i) => i.id === itemId) && target.items.length >= target.maxItems) {
        sendJson(res, 409, { message: `Column "${target.title}" is at its WIP limit (${target.maxItems}).` });
        return;
      }
      kanbanColumns = kanbanColumns.map((col) => {
        const without = col.items.filter((i) => i.id !== itemId);
        return col.id === toColumnId ? { ...col, items: [...without, moving!] } : { ...col, items: without };
      });
      sendJson(res, 200, { ok: true, id: itemId, message: `Moved "${moving.title}" to ${target.title}.` });
      return;
    }

    if (pathname === '/v1/studio/telemetry' && req.method === 'GET') {
      sendJson(res, 200, {
        resilienceScore: workspaceId === 'ws-india-ops' ? 84 : 76,
        sparklines: [
          { label: 'ESA Reports (7d)', value: '759', delta: '+14%', tone: 'good', series: [82, 95, 91, 108, 121, 128, 134] },
          { label: 'Phish Clicks (7d)', value: '104', delta: '-19%', tone: 'warn', series: [28, 24, 19, 14, 11, 8, 6] },
          { label: 'JIT Completions', value: '94%', delta: '+6%', tone: 'primary', series: [78, 81, 84, 88, 90, 92, 94] },
        ],
        meterSegments: [
          { label: 'Reported Safe', value: 64, tone: 'good' },
          { label: 'Ignored / Unopened', value: 26, tone: 'neutral' },
          { label: 'Clicked Lure', value: 7, tone: 'warn' },
          { label: 'Submitted Creds', value: 3, tone: 'danger' },
        ],
        regions: [
          { code: 'AE', label: 'UAE North Azure', users: 1840, score: 78 },
          { code: 'IN', label: 'India Production', users: 1290, score: 84 },
          { code: 'GB', label: 'UK G-Cloud HQ', users: 620, score: 89 },
          { code: 'SA', label: 'KSA Regional', users: 410, score: 72 },
          { code: 'SG', label: 'APAC Singapore', users: 315, score: 81 },
        ],
        heatmap: Array.from({ length: 28 }, (_, i) => ({
          date: `2026-11-${String(i + 1).padStart(2, '0')}`,
          count: (i * 7 + 3) % 16,
        })),
        timeline: [
          { id: 'ev-1', title: 'Zero-Dep SVG Chart Engine Live', timestamp: '10:15 GST', description: 'Replaced 542 kB ECharts with 12 kB accessible SVG charts + data table view.', tone: 'good', actor: 'Platform UI' },
          { id: 'ev-2', title: 'DKIM Rotation Verified (AE)', timestamp: '09:40 GST', description: '2048-bit key active on auth-notice.uiforge-sim.ae.', tone: 'primary', actor: 'Mail Ops' },
          { id: 'ev-3', title: 'High-Risk Click Cluster Detected', timestamp: '08:12 GST', description: '6 recipients in Branch Operations auto-enrolled in JIT coaching.', tone: 'warn', actor: 'ESA Engine' },
        ],
      });
      return;
    }

    if (pathname === '/v1/studio/settings' && (req.method === 'POST' || req.method === 'PATCH')) {
      const payload = JSON.parse((await readBody(req)).toString('utf8')) as Record<string, unknown>;
      sendJson(res, 200, { ok: true, id: 'studio-settings', message: `Saved workspace controls for "${String(payload.brandName ?? 'workspace')}".` });
      return;
    }

    if (pathname === '/v1/studio/lure' && req.method === 'POST') {
      const payload = JSON.parse((await readBody(req)).toString('utf8')) as { html?: string; profile?: string };
      sendJson(res, 200, {
        ok: true,
        id: `lure-${Date.now().toString(36)}`,
        message: `Saved ${payload.profile ?? 'email'} template (${String(payload.html ?? '').length} chars).`,
      });
      return;
    }

    if (pathname === '/v1/studio/rules' && req.method === 'POST') {
      const payload = JSON.parse((await readBody(req)).toString('utf8')) as { summary?: string };
      sendJson(res, 200, {
        ok: true,
        id: `rule-${Date.now().toString(36)}`,
        message: `Saved audience rule: ${payload.summary ?? 'custom'}`,
      });
      return;
    }

    if (pathname === '/v1/studio/ai-chat' && req.method === 'POST') {
      const payload = JSON.parse((await readBody(req)).toString('utf8')) as { prompt?: string };
      const q = String(payload.prompt ?? 'Summarize highest risk departments');
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type, x-workspace-id, x-role-profile, x-grpc-web, x-grpc-service, x-grpc-method, x-navree-client, x-navree-operation, x-navree-native',
      });
      const writeEvt = (obj: unknown) => res.write(`data: ${JSON.stringify(obj)}\n\n`);
      writeEvt({
        type: 'tool',
        tool: {
          id: `tl-${Date.now().toString(36)}`,
          toolName: 'query_workspace_risk',
          status: 'completed',
          summary: `Scanned ${workspaceId} (6 active simulations, 4,065 targets)`,
        },
      });
      const chunks = [
        `### UI Forge AI Risk Brief\n\nQuery: *${q}*\n\n`,
        `| Department | Risk Score | ESA Report Rate |\n|---|---:|---:|\n`,
        `| Branch Operations | 62 / 100 | 44% |\n`,
        `| Enterprise Sales | 51 / 100 | 52% |\n`,
        `| Finance & Treasury | 46 / 100 | 58% |\n\n`,
        `> **Recommended Action:** Auto-enroll **Branch Operations** repeat clickers in [Instant JIT Coaching](/studio) and enable **M1–M4 ESA Owned-Sender bypass**.\n`,
      ];
      for (const text of chunks) {
        writeEvt({ type: 'token', text });
      }
      writeEvt({ type: 'done' });
      res.end();
      return;
    }

    if (pathname === '/v1/studio/geo-risk' && req.method === 'GET') {
      sendJson(res, 200, {
        metrics: [
          { code: 'AE', value: 86, secondaryLabel: '1,840 users · 61% ESA reported' },
          { code: 'IN', value: 74, secondaryLabel: '1,290 users · 71% ESA reported' },
          { code: 'GB', value: 52, secondaryLabel: '620 users · 79% ESA reported' },
          { code: 'US', value: 68, secondaryLabel: '910 users · 65% ESA reported' },
          { code: 'SA', value: 92, secondaryLabel: '410 users · 49% ESA reported' },
          { code: 'DE', value: 38, secondaryLabel: '340 users · 81% ESA reported' },
          { code: 'FR', value: 44, secondaryLabel: '280 users · 74% ESA reported' },
          { code: 'SG', value: 61, secondaryLabel: '315 users · 68% ESA reported' },
          { code: 'AU', value: 31, secondaryLabel: '210 users · 83% ESA reported' },
          { code: 'BR', value: 47, secondaryLabel: '190 users · 62% ESA reported' },
        ],
      });
      return;
    }

    if (pathname === '/v1/studio/org-chart' && req.method === 'GET') {
      sendJson(res, 200, {
        root: {
          id: 'org-ceo',
          name: 'Tariq Haddad',
          role: 'Chief Information Security Officer',
          department: 'Leadership',
          riskScore: 22,
          children: [
            {
              id: 'org-fin',
              name: 'Amina Al-Mansoori',
              role: 'VP Finance & Treasury',
              department: 'Finance',
              riskScore: 46,
              children: [
                { id: 'org-ap', name: 'Nadia Karim', role: 'Wire Transfers Lead', department: 'Finance', riskScore: 64 },
              ],
            },
            {
              id: 'org-eng',
              name: 'Rohan Kulkarni',
              role: 'Head of Platform Engineering',
              department: 'Engineering',
              riskScore: 18,
              children: [
                { id: 'org-sec', name: 'Ananya Deshmukh', role: 'Cloud Security Lead', department: 'Engineering', riskScore: 14 },
              ],
            },
            {
              id: 'org-ops',
              name: 'Claire Dubois',
              role: 'Director of Branch Ops',
              department: 'Operations',
              riskScore: 67,
            },
          ],
        },
      });
      return;
    }

    if (pathname === '/v1/studio/voice-scenarios' && req.method === 'GET') {
      sendJson(res, 200, {
        scenarios: [
          {
            id: 'vish-mfa',
            label: 'IT Helpdesk MFA Reset Pretext',
            voice: 'LiveKit Neural (Gulf English)',
            difficulty: 'High',
            transcript: [
              { speaker: 'AI Caller', time: '00:03', text: 'Hello, this is Marcus from IT Security Desk. We detected an expired MFA certificate on your Outlook profile.' },
              { speaker: 'Target', time: '00:09', text: 'I was not notified about any certificate expiry. Can you share your ticket ID?' },
              { speaker: 'AI Caller', time: '00:14', text: 'Ticket #INC-99214. To avoid mailbox lockout in 10 minutes, please read the 6-digit code just sent to your phone.' },
              { speaker: 'Coaching Flag', time: '00:18', text: 'RED FLAG: Urgency pressure + unsolicited OTP request — employee should hang up and report via ESA.' },
            ],
          },
          {
            id: 'vish-wire',
            label: 'CFO Urgent Vendor IBAN Verification',
            voice: 'Deepfake Executive Clone (Lab)',
            difficulty: 'Critical',
            transcript: [
              { speaker: 'AI Caller', time: '00:04', text: 'Hi, I am stepping into a board meeting. Did the updated remittance to Gulf Horizon clear yet?' },
              { speaker: 'Coaching Flag', time: '00:11', text: 'RED FLAG: Authority impersonation + out-of-band bank coordinate change — enforce dual-channel callback.' },
            ],
          },
        ],
      });
      return;
    }

    if (pathname === '/v1/studio/policy-doc' && req.method === 'GET') {
      sendJson(res, 200, {
        title: 'UI Forge Acceptable Use & Phishing Reporting Policy (v2026.4)',
        subtitle: 'Signed compliance certificate & employee acknowledgment preview',
        pages: [
          {
            title: 'Page 1 · Policy Scope & Reporting SLA',
            html: '<div style="font-family:system-ui,sans-serif;padding:28px;color:#0f172a;line-height:1.6"><div style="border-bottom:2px solid #1d4ed8;padding-bottom:10px;margin-bottom:18px"><strong style="color:#1d4ed8;font-size:12px;letter-spacing:.08em">UI FORGE GOVERNANCE</strong><h1 style="margin:4px 0 0;font-size:20px">Email Security &amp; Phishing Reporting Standard</h1></div><p>All employees in <strong>Acme Bank UAE</strong> must report suspicious emails, SMS lures, QR vouchers, and unsolicited voice MFA requests via the <strong>ESA Report Button</strong> within 15 minutes.</p><ul><li>Never disclose 6-digit OTP or push approvals over phone or chat.</li><li>Verify vendor IBAN or wire changes using a known callback number.</li></ul></div>',
          },
          {
            title: 'Page 2 · Completion Certificate Template',
            html: '<div style="font-family:system-ui,sans-serif;padding:28px;text-align:center;border:6px double #1d4ed8;margin:12px;color:#0f172a"><div style="font-size:11px;letter-spacing:.14em;color:#1d4ed8;font-weight:700">CERTIFICATE OF SECURITY READINESS</div><h1 style="margin:12px 0;font-size:24px">Amina Al-Mansoori</h1><p style="color:#475569">Has successfully completed <strong>Q4 Anti-Phishing &amp; BEC Defense</strong> with 96% score.</p><p style="margin-top:20px;font-size:12px;color:#64748b">Issued 26 Nov 2026 · Verified by UI Forge v3</p></div>',
          },
        ],
      });
      return;
    }

    if (await handleActivityRoute(req, res, pathname, workspaceId, { service: activityService, stats, readBody, sendJson })) {
      return;
    }

    if (await handleRecipientsExtendedRoute(req, res, url, workspaceId, { service: recipientsService, stats, readBody, sendJson })) {
      return;
    }

    sendJson(res, 404, { message: `Not found: ${pathname}` });
    } catch (err) {
      if (err instanceof InputSecurityError) {
        sendJson(res, err.httpStatus, {
          message: err.message,
          code: err.code,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        });
        return;
      }
      sendJson(res, 500, { message: err instanceof Error ? err.message : 'Internal Server Error', code: 'INTERNAL' });
    }
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      const boundPort = typeof addr === 'object' && addr ? addr.port : port;
      resolve({
        server,
        port: boundPort,
        baseUrl: `http://127.0.0.1:${boundPort}`,
        stats,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`) {
  const port = Number(process.env.POC_API_PORT ?? 4901);
  void startPocApiServer(port).then((h) => {
    console.log(`[poc-api-server] listening on ${h.baseUrl}`);
  });
}
