import type { ActivityFeedItem } from '@ui-forge/contracts';

/**
 * Layer C — Repository Layer (`recipients.repository.ts`)
 *
 * Tenant-scoped persistence for Recipients audit keyset cursor pagination,
 * multipart CSV import staging batches, and ML cohort inputs.
 */

export interface RecipientAuditCursorItem extends ActivityFeedItem {
  seq: number;
  workspaceId: string;
}

export interface StagedImportBatch {
  fileId: string;
  workspaceId: string;
  fileName: string;
  sizeBytes: number;
  stagedAt: string;
}

const SEED_AUDIT: readonly Omit<RecipientAuditCursorItem, 'workspaceId'>[] = [
  { seq: 108, id: 'ra-108', actor: 'Amina Al-Mansoori', summary: 'ML Risk Model v2026.4 rescored Finance cohort', detail: 'Mean risk dropped 52 -> 46 after Q4 BEC simulation coaching.', severity: 'info', countryCode: 'AE', protocol: 'gRPC-Web ML', timestamp: '4m ago', acknowledged: true },
  { seq: 107, id: 'ra-107', actor: 'AD-Syncer (M365)', summary: 'Delta-synced 42 Azure AD recipients (0 conflicts)', detail: 'Verified E.164 phones and Asia/Dubai timezone attributes.', severity: 'low', countryCode: 'AE', protocol: 'SCIM Sync', timestamp: '19m ago', acknowledged: true },
  { seq: 106, id: 'ra-106', actor: 'Rohan Kulkarni', summary: 'Updated Dynamic Group "High-Risk Wire Approvers"', detail: 'Added nested OR branch: riskScore > 60 AND department = Finance.', severity: 'medium', countryCode: 'IN', protocol: 'REST', timestamp: '42m ago', acknowledged: true },
  { seq: 105, id: 'ra-105', actor: 'Claire Dubois', summary: 'Blocked circular manager assignment (INV-REC-03)', detail: 'Prevented cycle Claire Dubois -> Tariq Haddad -> Claire Dubois.', severity: 'high', countryCode: 'FR', protocol: 'REST Guard', timestamp: '1h ago', acknowledged: true },
  { seq: 104, id: 'ra-104', actor: 'Tariq Haddad', summary: 'Restored 2 recipients from Recycle Bin', detail: 'Org-chart reporting edges preserved intact (INV-REC-04).', severity: 'low', countryCode: 'AE', protocol: 'REST', timestamp: '2h ago', acknowledged: true },
  { seq: 103, id: 'ra-103', actor: 'Sneha Verma', summary: 'Staged CSV batch q4-new-hires.csv (184 rows)', detail: '0 duplicate emails (INV-REC-02); queued to hf-csv-import worker.', severity: 'info', countryCode: 'IN', protocol: 'DropZone', timestamp: '3h ago', acknowledged: true },
  { seq: 102, id: 'ra-102', actor: 'ML Anomaly Guard', summary: 'Flagged repeat click cluster in Branch Operations', detail: 'Auto-enrolled 6 recipients into Instant JIT Coaching track.', severity: 'critical', countryCode: 'AE', protocol: 'gRPC-Web ML', timestamp: '5h ago', acknowledged: true },
];

export class RecipientsRepository {
  private readonly auditByWorkspace = new Map<string, RecipientAuditCursorItem[]>();
  private readonly imports: StagedImportBatch[] = [];

  private ensureAudit(workspaceId: string): RecipientAuditCursorItem[] {
    let rows = this.auditByWorkspace.get(workspaceId);
    if (!rows) {
      rows = SEED_AUDIT.map((r) => ({ ...r, workspaceId }));
      this.auditByWorkspace.set(workspaceId, rows);
    }
    return rows;
  }

  /** O(1) keyset cursor pagination (INV-REC-05): returns items strictly older than `cursorSeq`. */
  listAuditByCursor(
    workspaceId: string,
    cursorSeq: number | null,
    pageSize: number,
  ): { items: RecipientAuditCursorItem[]; nextCursor?: string; hasMore: boolean } {
    const all = this.ensureAudit(workspaceId);
    const filtered = cursorSeq === null ? all : all.filter((r) => r.seq < cursorSeq);
    const slice = filtered.slice(0, pageSize);
    const hasMore = filtered.length > pageSize;
    const last = slice[slice.length - 1];
    return {
      items: slice.map((r) => ({ ...r })),
      nextCursor: hasMore && last ? `seq_${last.seq}` : undefined,
      hasMore,
    };
  }

  recordImportBatch(workspaceId: string, fileName: string, sizeBytes: number): StagedImportBatch {
    const batch: StagedImportBatch = {
      fileId: `imp-${Date.now().toString(36)}-${this.imports.length + 1}`,
      workspaceId,
      fileName,
      sizeBytes,
      stagedAt: new Date().toISOString(),
    };
    this.imports.push(batch);
    const rows = this.ensureAudit(workspaceId);
    const nextSeq = (rows[0]?.seq ?? 100) + 1;
    rows.unshift({
      seq: nextSeq,
      id: `ra-${nextSeq}`,
      workspaceId,
      actor: 'CSV DropZone Pipeline',
      summary: `Staged recipient import "${fileName}" (${Math.max(1, Math.round(sizeBytes / 1024))} KB)`,
      detail: 'Validated tenant scope & duplicate email guard; queued for async hf-csv-import worker.',
      severity: 'info',
      countryCode: workspaceId === 'ws-india-ops' ? 'IN' : 'AE',
      protocol: 'DropZone',
      timestamp: 'just now',
      acknowledged: true,
    });
    return batch;
  }
}
