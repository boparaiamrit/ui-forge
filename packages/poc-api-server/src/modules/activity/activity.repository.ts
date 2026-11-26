/**
 * Layer C — Repository / Data-Access Layer (`activity.repository.ts`)
 *
 * Strictly parameterized, tenant-scoped persistence boundary.
 * ZERO HTTP, gRPC, or business-rule branching lives in this file.
 * Mirrors the `activity_events` + `activity_audit_log` tables in `specs/modules/activity.module.yaml`.
 */

export interface ActivityEventRecord {
  id: string;
  workspaceId: string;
  actor: string;
  summary: string;
  detail?: string;
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical';
  countryCode?: string;
  protocol?: string;
  timestamp: string;
  acknowledged: boolean;
  deletedAt: string | null;
}

export interface ActivityAuditRecord {
  id: string;
  workspaceId: string;
  eventId: string;
  action: string;
  actorRole: string;
  traceId?: string;
  createdAt: string;
}

const SEED_EVENTS: readonly Omit<ActivityEventRecord, 'workspaceId' | 'deletedAt'>[] = [
  {
    id: 'act-901',
    actor: 'Amina Al-Mansoori',
    summary: 'Reported suspicious BEC wire-transfer request via ESA',
    detail: 'Domain spoofing finance-verify.example quarantined within 4 minutes.',
    severity: 'critical',
    countryCode: 'AE',
    protocol: 'gRPC-Web',
    timestamp: '2m ago',
    acknowledged: false,
  },
  {
    id: 'act-902',
    actor: 'Rohan Kulkarni',
    summary: 'Blocked unauthorized OAuth consent lure in Engineering',
    detail: 'Auto-triggered M1–M4 owned-sender verification + Slack alert.',
    severity: 'high',
    countryCode: 'IN',
    protocol: 'gRPC-Web',
    timestamp: '14m ago',
    acknowledged: false,
  },
  {
    id: 'act-903',
    actor: 'Claire Dubois',
    summary: 'Completed Instant JIT Coaching after QR payroll drill',
    detail: 'Score improved 64% -> 92% on Q4 Quishing module.',
    severity: 'medium',
    countryCode: 'FR',
    protocol: 'gRPC-Web',
    timestamp: '39m ago',
    acknowledged: true,
  },
  {
    id: 'act-904',
    actor: 'Tariq Haddad',
    summary: 'Approved UAE North SES simulation lane rotation',
    detail: '2048-bit DKIM verified on auth-notice.uiforge-sim.ae.',
    severity: 'low',
    countryCode: 'AE',
    protocol: 'gRPC-Web',
    timestamp: '1h ago',
    acknowledged: true,
  },
];

export class ActivityRepository {
  private readonly eventsByWorkspace = new Map<string, ActivityEventRecord[]>();
  private readonly auditLog: ActivityAuditRecord[] = [];

  private ensureWorkspace(workspaceId: string): ActivityEventRecord[] {
    let rows = this.eventsByWorkspace.get(workspaceId);
    if (!rows) {
      rows = SEED_EVENTS.map((e) => ({ ...e, workspaceId, deletedAt: null }));
      this.eventsByWorkspace.set(workspaceId, rows);
    }
    return rows;
  }

  listActiveByWorkspace(workspaceId: string): ActivityEventRecord[] {
    return this.ensureWorkspace(workspaceId)
      .filter((row) => row.workspaceId === workspaceId && row.deletedAt === null)
      .map((row) => ({ ...row }));
  }

  findActiveById(workspaceId: string, eventId: string): ActivityEventRecord | null {
    const hit = this.ensureWorkspace(workspaceId).find(
      (row) => row.id === eventId && row.workspaceId === workspaceId && row.deletedAt === null,
    );
    return hit ? { ...hit } : null;
  }

  markAcknowledged(workspaceId: string, eventId: string): ActivityEventRecord | null {
    const rows = this.ensureWorkspace(workspaceId);
    const idx = rows.findIndex((r) => r.id === eventId && r.workspaceId === workspaceId && r.deletedAt === null);
    if (idx < 0) return null;
    const updated: ActivityEventRecord = { ...rows[idx]!, acknowledged: true };
    rows[idx] = updated;
    return { ...updated };
  }

  appendAudit(entry: Omit<ActivityAuditRecord, 'id' | 'createdAt'>): ActivityAuditRecord {
    const record: ActivityAuditRecord = {
      ...entry,
      id: `aud-${this.auditLog.length + 1}`,
      createdAt: new Date().toISOString(),
    };
    this.auditLog.push(record);
    return record;
  }

  listAuditByWorkspace(workspaceId: string): readonly ActivityAuditRecord[] {
    return this.auditLog.filter((a) => a.workspaceId === workspaceId);
  }
}
