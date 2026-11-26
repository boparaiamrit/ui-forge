import type http from 'node:http';
import { assertPayloadByteLimit, InputSecurityError, parseSafeJsonPayload, type RoleProfile } from '@ui-forge/contracts';
import { RecipientsDomainError, type RecipientsRequestContext, type RecipientsService } from './recipients.service';

/**
 * Layer A — Thin Multi-Protocol Transport Adapter (`recipients.transport.ts`)
 *
 * Routes Recipients keyset cursor stream (Navree API), ML cohort scoring (gRPC-Web),
 * DropZone CSV staging (REST multipart), and Data Quality Brief (Navree Native).
 * ZERO business logic lives here.
 */

export interface RecipientsTransportDeps {
  service: RecipientsService;
  stats: { uploadCount: number; grpcCalls: number; navreeApiCalls: number; navreeNativeCalls: number };
  readBody: (req: http.IncomingMessage) => Promise<Buffer>;
  sendJson: (res: http.ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string>) => void;
}

export async function handleRecipientsExtendedRoute(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  workspaceId: string,
  deps: RecipientsTransportDeps,
): Promise<boolean> {
  const ctx: RecipientsRequestContext = {
    workspaceId,
    role: String(req.headers['x-role-profile'] ?? 'admin') as RoleProfile,
  };

  const isCursor = url.pathname === '/api/v1/navree/recipients/audit-stream' && req.method === 'GET';
  const isMlGrpc = url.pathname === '/grpc/hf.recipients.v1.RiskMlService/ScoreCohort' && req.method === 'POST';
  const isImport = url.pathname === '/v1/recipients/import' && req.method === 'POST';
  const isQuality = url.pathname === '/_navree/native/recipients-quality' && req.method === 'GET';

  if (!isCursor && !isMlGrpc && !isImport && !isQuality) return false;

  try {
    if (isCursor) {
      deps.stats.navreeApiCalls += 1;
      const cursor = url.searchParams.get('cursor') ?? undefined;
      const pageSize = Number(url.searchParams.get('pageSize') ?? '3');
      deps.sendJson(res, 200, deps.service.listAuditStream(ctx, cursor, pageSize));
      return true;
    }

    if (isMlGrpc) {
      deps.stats.grpcCalls += 1;
      const raw = (await deps.readBody(req)).toString('utf8');
      if (raw.trim().length > 0) parseSafeJsonPayload(raw);
      deps.sendJson(res, 200, deps.service.scoreMlCohort(ctx), { 'grpc-status': '0' });
      return true;
    }

    if (isImport) {
      deps.stats.uploadCount += 1;
      const raw = await deps.readBody(req);
      assertPayloadByteLimit(raw.length, 10 * 1024 * 1024);
      const rawText = raw.toString('utf8');
      const match = rawText.match(/filename="([^"]+)"/);
      const fileName = match?.[1] ?? 'recipients-import.csv';
      deps.sendJson(res, 200, deps.service.stageImportFile(ctx, fileName, raw.length));
      return true;
    }

    deps.stats.navreeNativeCalls += 1;
    deps.sendJson(res, 200, deps.service.buildDataQualityBrief(ctx));
    return true;
  } catch (err) {
    if (err instanceof RecipientsDomainError || err instanceof InputSecurityError) {
      deps.sendJson(
        res,
        err.httpStatus,
        { message: err.message, code: err.code, ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}) },
        isMlGrpc ? { 'grpc-status': err.grpcStatus } : undefined,
      );
      return true;
    }
    throw err;
  }
}
