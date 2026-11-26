import {
  FieldValidationError,
  type MutationRequest,
  type OfflineTransportAdapter,
  type PaginatedResult,
  type QueryRequest,
  type RemoteOption,
} from './transport';

/**
 * Optional UI Forge Demo Offline Adapter — kept strictly separate from transport.ts
 * so the framework core stays 100% reusable across unrelated applications.
 */

const FALLBACK_DOMAINS: RemoteOption[] = [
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

const FALLBACK_GROUPS: RemoteOption[] = [
  { value: 'grp-finance', label: 'Finance & Treasury', badge: '412 users', description: 'High wire-fraud exposure' },
  { value: 'grp-engineering', label: 'Platform Engineering', badge: '680 users', description: 'Privileged cloud access' },
  { value: 'grp-operations', label: 'Branch Operations', badge: '540 users', description: 'Frontline staff' },
  { value: 'grp-leadership', label: 'Executive Board', badge: '48 users', description: 'VIP BEC targets' },
  { value: 'grp-sales', label: 'Enterprise Sales', badge: '390 users', description: 'External email heavy' },
  { value: 'grp-hr', label: 'People & Talent', badge: '95 users', description: 'Resume & attachment handlers' },
  { value: 'grp-legal', label: 'Legal & Compliance', badge: '64 users', description: 'Contract & regulatory data' },
  { value: 'grp-contractors', label: 'External Contractors', badge: '230 users', description: 'Third-party mailboxes', disabled: true, disabledReason: 'Excluded by tenant legal policy' },
];

const FALLBACK_TAGS: RemoteOption[] = [
  { value: 'vip', label: 'vip', badge: '48' },
  { value: 'executive', label: 'executive', badge: '62' },
  { value: 'needs-jit', label: 'needs-jit', badge: '143' },
  { value: 'champion', label: 'champion', badge: '215' },
  { value: 'mfa-trained', label: 'mfa-trained', badge: '890' },
  { value: 'new-hire', label: 'new-hire', badge: '74' },
  { value: 'wire-approver', label: 'wire-approver', badge: '31' },
  { value: 'esa-reporter', label: 'esa-reporter', badge: '418' },
];

const FALLBACK_CATALOGS: Record<string, RemoteOption[]> = {
  '/v1/simulation-domains': FALLBACK_DOMAINS,
  '/v1/recipient-groups': FALLBACK_GROUPS,
  '/v1/tags': FALLBACK_TAGS,
};

let offlineCampaigns: Record<string, unknown>[] = [
  { id: 'cmp-q4-mfa', name: 'Q4 Microsoft 365 MFA Fatigue Drill', channel: 'email', status: 'running', sendingDomain: 'auth-notice.uiforge-sim.ae', targetGroup: 'grp-finance', targets: 1240, clickRate: 8.4, reportRate: 61.2, launchedAt: '2026-11-21T07:30:00Z', tags: ['mfa', 'executive'] },
  { id: 'cmp-payroll-qr', name: 'Year-End Payroll Bonus QR Lure', channel: 'qr', status: 'running', sendingDomain: 'hr-benefits.uiforge-sim.ae', targetGroup: 'grp-engineering', targets: 860, clickRate: 11.9, reportRate: 48.5, launchedAt: '2026-11-19T10:15:00Z', tags: ['qr', 'hr'] },
  { id: 'cmp-courier-sms', name: 'DHL Customs Fee Smishing Check', channel: 'smishing', status: 'completed', sendingDomain: 'track-alert.uiforge-sim.io', targetGroup: 'grp-operations', targets: 540, clickRate: 6.1, reportRate: 54.0, launchedAt: '2026-11-12T06:00:00Z', tags: ['smishing'] },
  { id: 'cmp-it-voice', name: 'IT Helpdesk Password Reset Vishing', channel: 'vishing', status: 'scheduled', sendingDomain: 'voice-ops.uiforge-sim.ae', targetGroup: 'grp-finance', targets: 310, clickRate: 0, reportRate: 0, launchedAt: '2026-11-29T08:00:00Z', tags: ['vishing'] },
  { id: 'cmp-doc-share', name: 'SharePoint Board Deck External Share', channel: 'email', status: 'completed', sendingDomain: 'docs-share.uiforge-sim.ai', targetGroup: 'grp-leadership', targets: 195, clickRate: 4.6, reportRate: 74.8, launchedAt: '2026-11-08T09:00:00Z', tags: ['bec', 'executive'] },
  { id: 'cmp-vpn-cert', name: 'GlobalProtect VPN Certificate Expiry', channel: 'email', status: 'completed', sendingDomain: 'netsec.uiforge-sim.ai', targetGroup: 'grp-engineering', targets: 920, clickRate: 5.2, reportRate: 69.3, launchedAt: '2026-11-02T11:45:00Z', tags: ['vpn'] },
];

const offlineRecipients: Record<string, unknown>[] = [
  { id: 'rec-01', fullName: 'Amina Al-Mansoori', email: 'amina.mansoori@acme-bank.ae', department: 'Finance', groupId: 'grp-finance', groupName: 'Finance & Treasury', riskScore: 24, status: 'active', tags: ['vip', 'mfa-trained'], lastTrainedAt: '2026-11-18T08:00:00Z' },
  { id: 'rec-02', fullName: 'Rohan Kulkarni', email: 'rohan.k@acme-bank.ae', department: 'Engineering', groupId: 'grp-engineering', groupName: 'Platform Engineering', riskScore: 18, status: 'active', tags: ['champion'], lastTrainedAt: '2026-11-22T12:30:00Z' },
  { id: 'rec-03', fullName: 'Claire Dubois', email: 'claire.dubois@acme-bank.ae', department: 'Operations', groupId: 'grp-operations', groupName: 'Branch Operations', riskScore: 67, status: 'active', tags: ['needs-jit'], lastTrainedAt: '2026-10-15T14:00:00Z' },
  { id: 'rec-04', fullName: 'Tariq Haddad', email: 'tariq.haddad@acme-bank.ae', department: 'Leadership', groupId: 'grp-leadership', groupName: 'Executive Board', riskScore: 31, status: 'active', tags: ['executive'], lastTrainedAt: '2026-11-10T09:00:00Z' },
];

const offlineTemplates: Record<string, unknown>[] = [
  { id: 'tpl-mfa-alert', title: 'Microsoft 365 MFA Prompt', category: 'Credential Capture', badge: 'Email', risk: 'High', updatedAt: '2026-11-21', previewHtml: '<div style="font-family:sans-serif;padding:16px"><h3>Security Alert</h3><p>Unusual sign-in detected in Dubai. Verify your session.</p></div>' },
  { id: 'tpl-payroll-qr', title: 'Year-End Bonus QR Statement', category: 'Quishing', badge: 'QR Code', risk: 'Medium', updatedAt: '2026-11-19', previewHtml: '<div style="font-family:sans-serif;padding:16px"><h3>HR Compensation</h3><p>Scan your personal QR voucher to review Q4 bonus.</p></div>' },
  { id: 'tpl-wire-bec', title: 'Vendor IBAN Change Notice', category: 'BEC / Wire Fraud', badge: 'Finance', risk: 'Critical', updatedAt: '2026-11-15', previewHtml: '<div style="font-family:sans-serif;padding:16px"><h3>Urgent Wire Update</h3><p>Please update remittance beneficiary details before 16:00.</p></div>' },
];

function offlinePage(source: Record<string, unknown>[], req: QueryRequest): PaginatedResult<Record<string, unknown>> {
  let list = [...source];
  const q = (req.search ?? '').trim().toLowerCase();
  if (q) list = list.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  const page = Math.max(1, req.page ?? 1);
  const pageSize = Math.max(1, req.pageSize ?? 8);
  const start = (page - 1) * pageSize;
  const items = list.slice(start, start + pageSize);
  return { items, total: list.length, page, pageSize, hasMore: start + items.length < list.length };
}

export const uiForgeDemoOfflineAdapter: OfflineTransportAdapter = {
  async fetchRemoteOptions(args) {
    const catalog = FALLBACK_CATALOGS[args.endpoint] ?? [];
    const q = args.query.trim().toLowerCase();
    const filtered = q ? catalog.filter((i) => i.label.toLowerCase().includes(q) || i.value.toLowerCase().includes(q)) : catalog;
    const start = (args.page - 1) * args.pageSize;
    const options = filtered.slice(start, start + args.pageSize);
    return { options, recommended: args.page === 1 && !q ? catalog.slice(0, 2) : [], total: filtered.length, hasMore: start + options.length < filtered.length };
  },
  async resolveRemoteOption(args) {
    const catalog = FALLBACK_CATALOGS[args.endpoint] ?? [];
    return catalog.find((o) => o.value === args.value) ?? null;
  },
  async query<T>(req: QueryRequest): Promise<T> {
    if (req.endpoint === '/v1/dashboard/kpis') {
      return { humanRiskScore: 43, humanRiskDelta: '-6.4%', activeCampaigns: 2, activeCampaignsDelta: '+2 this week', clickRate: 7.2, clickRateDelta: '-1.9%', reportRate: 63.8, reportRateDelta: '+8.1%' } as T;
    }
    if (req.endpoint === '/v1/dashboard/risk-trend') {
      return [{ month: 'Jun', clickRate: 14.2, reportRate: 41.0, riskScore: 58 }, { month: 'Nov', clickRate: 7.2, reportRate: 63.8, riskScore: 33 }] as T;
    }
    if (req.endpoint === '/v1/dashboard/department-risk') {
      return [{ department: 'Finance', riskScore: 46, reported: 58 }, { department: 'Engineering', riskScore: 22, reported: 79 }] as T;
    }
    if (req.endpoint === '/v1/phishing/kpis') {
      return { totalCampaigns: offlineCampaigns.length, runningCampaigns: 2, totalTargets: 4065, avgReportRate: 60.9 } as T;
    }
    if (req.endpoint === '/v1/phishing/campaigns') return offlinePage(offlineCampaigns, req) as T;
    if (req.endpoint === '/v1/recipients') return offlinePage(offlineRecipients, req) as T;
    if (req.endpoint === '/v1/studio/templates') return offlinePage(offlineTemplates, req) as T;
    if (req.endpoint === '/v1/studio/settings') {
      return {
        brandName: 'Acme Bank Security Awareness',
        brandAccent: '#1d4ed8',
        contactPhone: '+971501234567',
        sendWindowStart: '09:30',
        reviewDate: '2026-12-01',
        retentionDays: 90,
        mfaVerificationCode: '482910',
        notifyChannels: ['email', 'teams'],
        adminSecret: 'RotateMe!2026',
      } as T;
    }
    if (req.endpoint === '/v1/studio/kanban') {
      return {
        columns: [
          {
            id: 'draft',
            title: 'Draft Scenarios',
            items: [
              { id: 'c-1', title: 'Q1 Executive Wire Transfer BEC', subtitle: 'Finance & Treasury', badge: 'Email', tone: 'primary', assignee: 'Amina A.' },
              { id: 'c-2', title: 'VPN Token Renewal Smishing', subtitle: 'Platform Engineering', badge: 'SMS', tone: 'warn', assignee: 'Rohan K.' },
            ],
          },
          {
            id: 'review',
            title: 'QA & Legal Review',
            maxItems: 2,
            items: [
              { id: 'c-3', title: 'HR Bonus Statement QR Lure', subtitle: 'All Employees', badge: 'Quishing', tone: 'neutral', assignee: 'Claire D.' },
            ],
          },
          {
            id: 'live',
            title: 'Scheduled / Live',
            items: [
              { id: 'c-4', title: 'M365 MFA Fatigue Drill', subtitle: '1,240 targets', badge: 'Running', tone: 'good', assignee: 'SOC Ops' },
            ],
          },
        ],
      } as T;
    }
    if (req.endpoint === '/v1/studio/telemetry') {
      return {
        resilienceScore: 76,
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
        ],
        heatmap: Array.from({ length: 28 }, (_, i) => ({
          date: `2026-11-${String(i + 1).padStart(2, '0')}`,
          count: (i * 7 + 3) % 16,
        })),
        timeline: [
          { id: 'ev-1', title: 'Zero-Dep SVG Chart Engine Live', timestamp: '10:15 GST', description: 'Pure SVG charts + data table view.', tone: 'good', actor: 'Platform UI' },
        ],
      } as T;
    }
    if (req.endpoint === '/v1/studio/geo-risk') {
      return {
        metrics: [
          { code: 'AE', value: 86, secondaryLabel: '1,840 users' },
          { code: 'IN', value: 74, secondaryLabel: '1,290 users' },
          { code: 'GB', value: 52, secondaryLabel: '620 users' },
        ],
      } as T;
    }
    if (req.endpoint === '/v1/studio/org-chart') {
      return {
        root: {
          id: 'org-ceo',
          name: 'Tariq Haddad',
          role: 'CISO',
          department: 'Leadership',
          riskScore: 22,
          children: [
            { id: 'org-fin', name: 'Amina Al-Mansoori', role: 'VP Finance', department: 'Finance', riskScore: 46 },
            { id: 'org-eng', name: 'Rohan Kulkarni', role: 'Head of Engineering', department: 'Engineering', riskScore: 18 },
          ],
        },
      } as T;
    }
    if (req.endpoint === '/v1/studio/voice-scenarios') {
      return {
        scenarios: [
          {
            id: 'vish-mfa',
            label: 'IT Helpdesk MFA Reset Pretext',
            voice: 'LiveKit Neural',
            difficulty: 'High',
            transcript: [{ speaker: 'AI Caller', time: '00:03', text: 'Hello, verifying your MFA token.' }],
          },
        ],
      } as T;
    }
    if (req.endpoint === '/v1/studio/policy-doc') {
      return {
        title: 'Security Policy',
        subtitle: 'Preview',
        pages: [{ title: 'Page 1', html: '<p>Security policy content.</p>' }],
      } as T;
    }
    if (req.endpoint.startsWith('/v1/phishing/campaign-detail')) {
      return { ...offlineCampaigns[0], dkimStatus: 'Verified (2048-bit)', deliveryLane: 'SES Simulation Pool (UAE)' } as T;
    }
    if (req.endpoint === '/v1/phishing/campaign-funnel') {
      return [{ stage: 'Delivered', count: 1240 }, { stage: 'Reported (ESA)', count: 759 }] as T;
    }
    if (req.endpoint === '/v1/phishing/campaign-targets') {
      return offlinePage(offlineRecipients.map((r, i) => ({ id: `act-${i + 1}`, recipientName: r.fullName, email: r.email, department: r.department, stage: 'reported', eventAt: r.lastTrainedAt })), req) as T;
    }
    throw new Error(`Unknown offline endpoint: ${req.endpoint}`);
  },
  async mutation(args: MutationRequest) {
    if (args.endpoint === '/v1/phishing/campaigns' && String(args.payload.name ?? '').toLowerCase().includes('duplicate')) {
      throw new FieldValidationError('Validation failed', { name: 'Campaign name already exists in this workspace.' });
    }
    if (args.endpoint === '/v1/phishing/campaigns') {
      const id = `cmp-${Date.now().toString(36)}`;
      offlineCampaigns = [{ id, name: String(args.payload.name ?? 'Untitled'), channel: String(args.payload.channel ?? 'email'), status: 'running', sendingDomain: String(args.payload.sendingDomain ?? ''), targetGroup: String(args.payload.targetGroup ?? ''), targets: 320, clickRate: 0, reportRate: 0, launchedAt: new Date().toISOString(), tags: ['spec'] }, ...offlineCampaigns];
      return { ok: true, id, message: `Campaign "${String(args.payload.name)}" created.` };
    }
    return { ok: true, id: `mut-${Date.now().toString(36)}`, message: 'Saved successfully.' };
  },
};
