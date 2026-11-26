import type http from 'node:http';
import { InputSecurityError, parseSafeJsonPayload, type RoleProfile } from '@ui-forge/contracts';
import { ActivityDomainError, type ActivityRequestContext, type ActivityService } from './activity.service';

/**
 * Layer A — Thin Multi-Protocol Transport Adapter (`activity.transport.ts`)
 *
 * Strictly translates wire HTTP / gRPC-Web / Navree API / Navree Native envelopes
 * into `ActivityService` calls and maps `ActivityDomainError` back to exact
 * HTTP + `grpc-status` headers declared in `specs/protocol.yaml`.
 * ZERO business logic lives here.
 */

export interface ActivityTransportDeps {
  service: ActivityService;
  stats: { grpcCalls: number; navreeApiCalls: number; navreeNativeCalls: number };
  readBody: (req: http.IncomingMessage) => Promise<Buffer>;
  sendJson: (res: http.ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string>) => void;
}

export async function handleActivityRoute(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  pathname: string,
  workspaceId: string,
  deps: ActivityTransportDeps,
): Promise<boolean> {
  const ctx: ActivityRequestContext = {
    workspaceId,
    role: String(req.headers['x-role-profile'] ?? 'admin') as RoleProfile,
    traceId: req.headers['x-trace-id'] ? String(req.headers['x-trace-id']) : undefined,
  };

  const isGrpc = pathname === '/grpc/hf.activity.v1.ActivityService/ListEvents' && req.method === 'POST';
  const isStats = pathname === '/api/v1/navree/activity-stats' && req.method === 'GET';
  const isAck = pathname === '/api/v1/navree/activity-feed/ack' && req.method === 'POST';
  const isBrief = pathname === '/_navree/native/activity-brief' && req.method === 'GET';

  if (!isGrpc && !isStats && !isAck && !isBrief) return false;

  try {
    if (isGrpc) {
      deps.stats.grpcCalls += 1;
      const raw = (await deps.readBody(req)).toString('utf8');
      const body = raw.trim().length > 0 ? parseSafeJsonPayload<{ request?: { severity?: string } }>(raw) : {};
      const result = deps.service.listEvents(ctx, String(body.request?.severity ?? 'all'));
      deps.sendJson(res, 200, result, { 'grpc-status': '0' });
      return true;
    }

    if (isStats) {
      deps.stats.navreeApiCalls += 1;
      deps.sendJson(res, 200, deps.service.getStats(ctx));
      return true;
    }

    if (isAck) {
      deps.stats.navreeApiCalls += 1;
      const body = parseSafeJsonPayload<{ id?: string }>((await deps.readBody(req)).toString('utf8'));
      deps.sendJson(res, 200, deps.service.acknowledgeEvent(ctx, String(body.id ?? '')));
      return true;
    }

    deps.stats.navreeNativeCalls += 1;
    deps.sendJson(res, 200, deps.service.buildNativeBrief(ctx));
    return true;
  } catch (err) {
    if (err instanceof ActivityDomainError || err instanceof InputSecurityError) {
      deps.sendJson(
        res,
        err.httpStatus,
        { message: err.message, code: err.code, ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}) },
        isGrpc ? { 'grpc-status': err.grpcStatus } : undefined,
      );
      return true;
    }
    throw err;
  }
}
