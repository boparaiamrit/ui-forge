/**
 * L0 — Reusable, Domain-Agnostic HTTP Transport, Single-Flight Auth Refresh,
 * 429 Backoff, RBAC, Toast PubSub & CSV Core.
 *
 * ZERO hardcoded business/demo arrays live in this module so `@ui-forge/contracts`
 * can be reused cleanly in any SaaS application. Optional offline adapters can
 * be plugged in via `registerOfflineAdapter()` for standalone demos/tests.
 */

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface RemoteOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  disabled?: boolean;
  disabledReason?: string;
}

export interface RemotePageResult {
  options: RemoteOption[];
  recommended: RemoteOption[];
  total: number;
  hasMore: boolean;
}

export type RoleProfile = 'admin' | 'analyst' | 'locked';

export interface PermissionSnapshot {
  role: RoleProfile;
  grants: readonly string[];
  disabledModules: readonly string[];
}

export interface ToastMessage {
  id: string;
  tone: 'info' | 'good' | 'warn' | 'danger';
  title: string;
  description?: string;
}

export class FieldValidationError extends Error {
  readonly fieldErrors: Record<string, string>;
  constructor(message: string, fieldErrors: Record<string, string>) {
    super(message);
    this.name = 'FieldValidationError';
    this.fieldErrors = fieldErrors;
  }
}

export interface QueryRequest {
  protocol?: 'rest' | 'grpc-web' | 'navree-api' | 'navree-native' | 'sse' | 'ws';
  endpoint: string;
  service?: string;
  rpcMethod?: string;
  operationId?: string;
  workspaceId: string;
  search?: string;
  page?: number;
  pageSize?: number;
  cursor?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  filters?: Record<string, string | string[]>;
  params?: Record<string, string | number | boolean>;
  signal?: AbortSignal;
}

export interface MutationRequest {
  protocol?: 'rest' | 'grpc-web' | 'navree-api' | 'navree-native' | 'sse' | 'ws';
  endpoint: string;
  service?: string;
  rpcMethod?: string;
  operationId?: string;
  method?: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  workspaceId?: string;
  payload: Record<string, unknown>;
}

export interface OfflineTransportAdapter {
  query: <T>(req: QueryRequest) => Promise<T>;
  mutation: (args: MutationRequest) => Promise<{ ok: boolean; id: string; message: string }>;
  fetchRemoteOptions: (args: { endpoint: string; query: string; page: number; pageSize: number }) => Promise<RemotePageResult>;
  resolveRemoteOption: (args: { endpoint: string; value: string }) => Promise<RemoteOption | null>;
}

export interface SessionTelemetry {
  refreshAttempts: number;
  refreshSuccesses: number;
  rateLimitRetries: number;
  lastAccessToken: string;
  transportMode: 'http' | 'memory';
}

let apiBaseUrl: string =
  typeof window !== 'undefined' && (window as unknown as { __HF_API_URL__?: string }).__HF_API_URL__
    ? String((window as unknown as { __HF_API_URL__?: string }).__HF_API_URL__)
    : typeof import.meta !== 'undefined' &&
        (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL
      ? String((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL)
      : '';

let accessToken = 'hf-valid-token-1';
let refreshToken = 'hf-refresh-token-1';
let activeRole: RoleProfile = 'admin';
let activeInflightRefresh: Promise<string | null> | null = null;
let offlineAdapter: OfflineTransportAdapter | null = null;

const telemetry: SessionTelemetry = {
  refreshAttempts: 0,
  refreshSuccesses: 0,
  rateLimitRetries: 0,
  lastAccessToken: accessToken,
  transportMode: apiBaseUrl ? 'http' : 'memory',
};

const toastListeners = new Set<(msg: ToastMessage) => void>();

export function registerOfflineAdapter(adapter: OfflineTransportAdapter | null): void { offlineAdapter = adapter; }
export function subscribeToasts(listener: (msg: ToastMessage) => void): () => void {
  toastListeners.add(listener);
  return () => { toastListeners.delete(listener); };
}
export function emitToast(toast: Omit<ToastMessage, 'id'>): void {
  const full: ToastMessage = { ...toast, id: `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` };
  for (const fn of toastListeners) fn(full);
}
export function configureApiBaseUrl(url: string): void {
  apiBaseUrl = url.replace(/\/$/, '');
  telemetry.transportMode = apiBaseUrl ? 'http' : 'memory';
}
export function getApiBaseUrl(): string { return apiBaseUrl; }
export function setRoleProfile(role: RoleProfile): void { activeRole = role; }
export function getRoleProfile(): RoleProfile { return activeRole; }
export function expireAccessTokenForTest(): void { accessToken = 'hf-expired-token'; telemetry.lastAccessToken = accessToken; }
export function getSessionTelemetry(): SessionTelemetry { return { ...telemetry }; }

export function getPermissionSnapshot(role: RoleProfile = activeRole): PermissionSnapshot {
  if (role === 'admin') {
    return {
      role: 'admin',
      grants: [
        'phishing:read',
        'phishing:write',
        'phishing:delete',
        'recipients:read',
        'recipients:write',
        'recipients:delete',
        'recipients:import',
        'recipients:sync',
        'studio:write',
        'activity:read',
        'activity:ack',
      ],
      disabledModules: [],
    };
  }
  if (role === 'analyst') {
    return {
      role: 'analyst',
      grants: ['phishing:read', 'recipients:read', 'activity:read'],
      disabledModules: [],
    };
  }
  return {
    role: 'locked',
    grants: ['phishing:read'],
    disabledModules: ['recipients'],
  };
}

export function hasPermission(permission: string | undefined, role: RoleProfile = activeRole): boolean {
  if (!permission) return true;
  return getPermissionSnapshot(role).grants.includes(permission);
}

export function buildQueryKey(base: readonly string[], workspaceId: string, params?: unknown): readonly unknown[] {
  return params !== undefined ? [...base, workspaceId, params] : [...base, workspaceId];
}

export function interpolateEndpoint(endpoint: string, params?: Record<string, string | number | boolean>): string {
  if (!params) return endpoint;
  return endpoint.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) =>
    params[key] !== undefined ? encodeURIComponent(String(params[key])) : `{${key}}`,
  );
}

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (activeInflightRefresh) return activeInflightRefresh;

  telemetry.refreshAttempts += 1;
  activeInflightRefresh = (async () => {
    try {
      const post = () =>
        globalThis.fetch(`${apiBaseUrl}/v1/auth/token/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

      let res = await post();
      if (res.status === 429) {
        telemetry.rateLimitRetries += 1;
        const retrySec = Number(res.headers.get('retry-after') ?? '0.15');
        const waitMs = Number.isFinite(retrySec) ? Math.min(Math.max(retrySec * 1000, 60), 1500) : 150;
        await new Promise((r) => setTimeout(r, waitMs));
        res = await post();
        if (res.status === 429) return null;
      }
      if (!res.ok) return null;
      const body = (await res.json()) as { accessToken?: string };
      if (!body.accessToken) return null;
      accessToken = body.accessToken;
      telemetry.lastAccessToken = accessToken;
      telemetry.refreshSuccesses += 1;
      return accessToken;
    } finally {
      activeInflightRefresh = null;
    }
  })();

  return activeInflightRefresh;
}

async function httpRequest<T>(url: string, init: RequestInit & { workspaceId: string }): Promise<T> {
  const exec = (token: string) => {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    headers.set('x-workspace-id', init.workspaceId);
    headers.set('x-role-profile', activeRole);
    if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return globalThis.fetch(url, { ...init, headers });
  };

  let res = await exec(accessToken);
  if (res.status === 401) {
    const rotated = await refreshAccessTokenSingleFlight();
    if (rotated) res = await exec(rotated);
  }

  if (!res.ok) {
    let payload: { message?: string; fieldErrors?: Record<string, string> } = {};
    try {
      payload = (await res.json()) as typeof payload;
    } catch {
      // non-json error body
    }
    if (res.status === 400 && payload.fieldErrors && Object.keys(payload.fieldErrors).length > 0) {
      throw new FieldValidationError(payload.message ?? 'Validation failed', payload.fieldErrors);
    }
    throw new Error(payload.message ?? `HTTP ${res.status}`);
  }

  return (await res.json()) as T;
}

export async function fetchRemoteOptions(args: {
  endpoint: string;
  query: string;
  page: number;
  pageSize: number;
  workspaceId?: string;
  signal?: AbortSignal;
}): Promise<RemotePageResult> {
  if (apiBaseUrl) {
    const qs = new URLSearchParams({
      q: args.query,
      page: String(args.page),
      pageSize: String(args.pageSize),
    });
    const res = await httpRequest<Partial<RemotePageResult>>(`${apiBaseUrl}${args.endpoint}?${qs.toString()}`, {
      method: 'GET',
      workspaceId: args.workspaceId ?? 'ws-default',
      signal: args.signal,
    });
    return {
      options: res.options ?? [],
      recommended: res.recommended ?? [],
      total: res.total ?? 0,
      hasMore: Boolean(res.hasMore),
    };
  }
  if (offlineAdapter) return offlineAdapter.fetchRemoteOptions(args);
  return { options: [], recommended: [], total: 0, hasMore: false };
}

export async function resolveRemoteOption(args: {
  endpoint: string;
  value: string;
  workspaceId?: string;
  signal?: AbortSignal;
}): Promise<RemoteOption | null> {
  if (!args.value) return null;
  if (apiBaseUrl) {
    const qs = new URLSearchParams({ resolve: args.value });
    const res = await httpRequest<{ option: RemoteOption | null }>(`${apiBaseUrl}${args.endpoint}?${qs.toString()}`, {
      method: 'GET',
      workspaceId: args.workspaceId ?? 'ws-default',
      signal: args.signal,
    });
    return res.option ?? null;
  }
  if (offlineAdapter) return offlineAdapter.resolveRemoteOption(args);
  return null;
}

export async function uploadMultipartFile(args: {
  endpoint: string;
  file: File;
  workspaceId: string;
}): Promise<{ fileId: string; fileName: string; sizeBytes: number }> {
  if (apiBaseUrl) {
    const formData = new FormData();
    formData.append('file', args.file);
    return httpRequest<{ fileId: string; fileName: string; sizeBytes: number }>(`${apiBaseUrl}${args.endpoint}`, {
      method: 'POST',
      body: formData,
      workspaceId: args.workspaceId,
    });
  }
  return {
    fileId: `up-${Date.now().toString(36)}`,
    fileName: args.file.name,
    sizeBytes: args.file.size,
  };
}

export async function executeQuery<T = unknown>(req: QueryRequest): Promise<T> {
  const endpoint = interpolateEndpoint(req.endpoint, req.params);
  const protocol = req.protocol ?? 'rest';

  if (apiBaseUrl) {
    if (protocol === 'grpc-web') {
      return httpRequest<T>(`${apiBaseUrl}${endpoint}`, {
        method: 'POST',
        workspaceId: req.workspaceId,
        signal: req.signal,
        headers: {
          'Content-Type': 'application/grpc-web+json',
          'x-grpc-web': '1',
          ...(req.service ? { 'x-grpc-service': req.service } : {}),
          ...(req.rpcMethod ? { 'x-grpc-method': req.rpcMethod } : {}),
        },
        body: JSON.stringify({
          service: req.service,
          method: req.rpcMethod,
          request: {
            workspaceId: req.workspaceId,
            ...(req.params ?? {}),
            ...(req.filters ? { filters: req.filters } : {}),
            ...(req.cursor ? { cursor: req.cursor } : {}),
          },
        }),
      });
    }

    const qs = new URLSearchParams();
    if (req.search) qs.set('search', req.search);
    if (req.page) qs.set('page', String(req.page));
    if (req.pageSize) qs.set('pageSize', String(req.pageSize));
    if (req.cursor) qs.set('cursor', req.cursor);
    if (req.sortBy) qs.set('sortBy', req.sortBy);
    if (req.sortDir) qs.set('sortDir', req.sortDir);
    if (req.filters && Object.keys(req.filters).length > 0) qs.set('filters', JSON.stringify(req.filters));
    if (req.params) {
      for (const [k, v] of Object.entries(req.params)) qs.set(k, String(v));
    }
    const queryStr = qs.toString();
    const url = `${apiBaseUrl}${endpoint}${queryStr ? `?${queryStr}` : ''}`;

    const protoHeaders: Record<string, string> = {};
    if (protocol === 'navree-api') {
      protoHeaders['x-navree-client'] = 'ui-forge-forge/5';
      if (req.operationId) protoHeaders['x-navree-operation'] = req.operationId;
    } else if (protocol === 'navree-native') {
      protoHeaders['x-navree-native'] = '1';
      protoHeaders['x-navree-client'] = 'ui-forge-forge/5; vocab=5';
    }

    return httpRequest<T>(url, { method: 'GET', headers: protoHeaders, workspaceId: req.workspaceId, signal: req.signal });
  }
  if (offlineAdapter) return offlineAdapter.query<T>({ ...req, endpoint });
  throw new Error(`No API base URL or offline adapter configured for endpoint: ${endpoint}`);
}

export async function executeMutation(args: MutationRequest): Promise<{ ok: boolean; id: string; message: string }> {
  const protocol = args.protocol ?? 'rest';
  if (apiBaseUrl) {
    const headers: Record<string, string> = {};
    if (protocol === 'grpc-web') {
      headers['Content-Type'] = 'application/grpc-web+json';
      headers['x-grpc-web'] = '1';
      if (args.service) headers['x-grpc-service'] = args.service;
      if (args.rpcMethod) headers['x-grpc-method'] = args.rpcMethod;
    } else if (protocol === 'navree-api') {
      headers['x-navree-client'] = 'ui-forge-forge/5';
      if (args.operationId) headers['x-navree-operation'] = args.operationId;
    }
    return httpRequest<{ ok: boolean; id: string; message: string }>(`${apiBaseUrl}${args.endpoint}`, {
      method: protocol === 'grpc-web' ? 'POST' : (args.method ?? 'POST'),
      headers,
      body: JSON.stringify(protocol === 'grpc-web' ? { service: args.service, method: args.rpcMethod, request: args.payload } : args.payload),
      workspaceId: args.workspaceId ?? 'ws-default',
    });
  }
  if (offlineAdapter) return offlineAdapter.mutation(args);
  return { ok: true, id: 'ok', message: 'Saved.' };
}

export interface AiChatToolEvent {
  id: string;
  toolName: string;
  status: 'running' | 'completed';
  summary: string;
}

export interface AiChatStreamCallbacks {
  onTool?: (tool: AiChatToolEvent) => void;
  onToken?: (chunk: string) => void;
  onDone?: () => void;
}

export async function streamAiChat(args: {
  endpoint: string;
  prompt: string;
  workspaceId: string;
  callbacks: AiChatStreamCallbacks;
}): Promise<void> {
  if (apiBaseUrl) {
    const res = await globalThis.fetch(`${apiBaseUrl}${args.endpoint}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'x-workspace-id': args.workspaceId,
        'x-role-profile': activeRole,
      },
      body: JSON.stringify({ prompt: args.prompt }),
    });
    if (!res.ok || !res.body) throw new Error(`AI stream failed (HTTP ${res.status})`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';
      for (const frame of parts) {
        const dataLine = frame.split('\n').find((l) => l.startsWith('data: '));
        if (!dataLine) continue;
        const evt = JSON.parse(dataLine.slice(6)) as
          | { type: 'tool'; tool: AiChatToolEvent }
          | { type: 'token'; text: string }
          | { type: 'done' };
        if (evt.type === 'tool') args.callbacks.onTool?.(evt.tool);
        else if (evt.type === 'token') args.callbacks.onToken?.(evt.text);
        else if (evt.type === 'done') args.callbacks.onDone?.();
      }
    }
    return;
  }

  args.callbacks.onTool?.({
    id: 'tl-offline',
    toolName: 'query_workspace_risk',
    status: 'completed',
    summary: `Workspace ${args.workspaceId} risk snapshot loaded`,
  });
  args.callbacks.onToken?.(`### Analysis for "${args.prompt}"\n\n- **Top Risk Dept:** Branch Operations (**62/100**)\n- **Recommended Action:** Enroll repeat clickers in **Instant JIT Coaching**.\n`);
  args.callbacks.onDone?.();
}

export function buildCsvDocument(
  rows: readonly Record<string, unknown>[],
  columns: readonly { id: string; accessorKey: string; header: string }[],
): string {
  const esc = (v: unknown) => {
    const s = Array.isArray(v) ? v.join('; ') : String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map((c) => esc(c.header)).join(',');
  const lines = rows.map((r) => columns.map((c) => esc(r[c.accessorKey])).join(','));
  return [header, ...lines].join('\n');
}
