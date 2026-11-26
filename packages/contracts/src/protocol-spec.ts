import { z } from 'zod';
import { TransportProtocolSchema, collectUiRegions } from './ui-node-schema';
import type { PageSpec } from './dsl-schema';

/**
 * L0 — Master Protocol & Domain Contract Schemas (Protocol-First Law)
 *
 * Mechanically enforces that:
 *  1. `specs/protocol.yaml` defines valid transport headers, auth flow, and security invariants.
 *  2. `specs/contracts/*.contract.yaml` defines backend entities, business invariants, RBAC, and operations.
 *  3. Every frontend `specs/pages/*.yaml` that targets a contracted endpoint MUST match
 *     the exact protocol, gRPC service/method, or Navree operationId declared in `specs/contracts/*`.
 */

export const ProtocolSpecSchema = z.object({
  protocolVersion: z.string().min(1),
  uiVocabVersion: z.number().int().min(1),
  compatPolicy: z.string().min(1),
  headers: z.object({
    auth: z.string().min(1),
    tenantWorkspace: z.string().min(1),
    roleProfile: z.string().min(1),
    idempotencyKey: z.string().min(1),
    traceId: z.string().min(1),
    grpcWeb: z.string().min(1),
    grpcService: z.string().min(1),
    grpcMethod: z.string().min(1),
    navreeClient: z.string().min(1),
    navreeOperation: z.string().min(1),
    navreeNative: z.string().min(1),
  }),
  authFlow: z.object({
    tokenScheme: z.string().min(1),
    refreshEndpoint: z.string().startsWith('/'),
    singleFlightRefresh: z.boolean(),
    retry429WithRetryAfter: z.boolean(),
  }),
  transports: z.record(z.string(), z.record(z.string(), z.unknown())),
  securityInvariants: z.object({
    tenantScopingRequired: z.boolean(),
    rbacCheckedOnServerAndClient: z.boolean(),
    bidiWrapUserText: z.boolean(),
    sandboxUntrustedHtml: z.boolean(),
    zeroThirdPartyUiDeps: z.boolean(),
  }),
});
export type ProtocolSpec = z.infer<typeof ProtocolSpecSchema>;

export const ContractOperationSchema = z.object({
  id: z.string().min(1),
  protocol: TransportProtocolSchema,
  endpoint: z.string().startsWith('/'),
  httpMethod: z.enum(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']),
  service: z.string().optional(),
  rpcMethod: z.string().optional(),
  operationId: z.string().optional(),
  permission: z.string().optional(),
  idempotent: z.boolean().optional(),
  auditEvent: z.string().optional(),
  input: z.record(z.string(), z.unknown()).optional(),
  output: z.record(z.string(), z.unknown()),
  errors: z.array(z.object({ code: z.string(), meaning: z.string() })).optional(),
});

export const DomainContractSchema = z.object({
  domain: z.string().min(1),
  version: z.string().min(1),
  owner: z.string().min(1),
  tenantScoped: z.boolean(),
  permissions: z.array(z.object({ id: z.string().min(1), description: z.string().min(1) })).min(1),
  entities: z.record(z.string(), z.record(z.string(), z.unknown())),
  businessInvariants: z
    .array(z.object({ id: z.string().min(1), rule: z.string().min(1), onViolation: z.string().min(1) }))
    .min(1),
  operations: z.array(ContractOperationSchema).min(1),
});
export type DomainContractSpec = z.infer<typeof DomainContractSchema>;

export const MigrationManifestSchema = z.object({
  migrationId: z.string().min(1),
  module: z.string().min(1),
  legacySource: z.object({
    framework: z.string().min(1),
    routes: z.array(z.string().startsWith('/')).min(1),
    legacyDependenciesRemoved: z.array(z.string()),
  }),
  targetSpec: z.object({
    protocolFile: z.string().min(1),
    contractFile: z.string().min(1),
    pageFile: z.string().min(1),
    targetRoute: z.string().startsWith('/'),
  }),
  parityGates: z.array(z.string().min(1)).min(1),
  cutoverStrategy: z.object({
    mode: z.string().min(1),
    rollbackPlan: z.string().min(1),
  }),
});
export type MigrationManifestSpec = z.infer<typeof MigrationManifestSchema>;

export interface ProtocolViolation {
  file: string;
  rule: string;
  message: string;
}

/**
 * Cross-validates `protocol.yaml`, `contracts/*.contract.yaml`, and `pages/*.yaml`.
 * Guarantees frontend specs never drift from backend protocol/RPC/operationId definitions.
 */
export function validateProtocolConformance(
  protocol: ProtocolSpec,
  contracts: readonly DomainContractSpec[],
  pages: readonly PageSpec[],
): ProtocolViolation[] {
  const violations: ProtocolViolation[] = [];

  if (!protocol.securityInvariants.tenantScopingRequired || !protocol.securityInvariants.zeroThirdPartyUiDeps) {
    violations.push({
      file: 'specs/protocol.yaml',
      rule: 'protocol-security-invariants',
      message: 'Master protocol MUST enforce tenantScopingRequired=true and zeroThirdPartyUiDeps=true.',
    });
  }

  const opsByEndpoint = new Map<string, z.infer<typeof ContractOperationSchema>>();

  for (const contract of contracts) {
    const permIds = new Set(contract.permissions.map((p) => p.id));
    if (!contract.tenantScoped) {
      violations.push({
        file: `specs/contracts/${contract.domain}.contract.yaml`,
        rule: 'contract-tenant-scoped',
        message: `Domain contract "${contract.domain}" must set tenantScoped: true.`,
      });
    }
    for (const op of contract.operations) {
      if (op.protocol === 'grpc-web' && (!op.service || !op.rpcMethod)) {
        violations.push({
          file: `specs/contracts/${contract.domain}.contract.yaml`,
          rule: 'contract-grpc-service-method',
          message: `Operation "${op.id}" uses grpc-web without service & rpcMethod.`,
        });
      }
      if (op.protocol === 'navree-api' && !op.operationId) {
        violations.push({
          file: `specs/contracts/${contract.domain}.contract.yaml`,
          rule: 'contract-navree-operation-id',
          message: `Operation "${op.id}" uses navree-api without operationId.`,
        });
      }
      if (op.permission && !permIds.has(op.permission)) {
        violations.push({
          file: `specs/contracts/${contract.domain}.contract.yaml`,
          rule: 'contract-permission-declared',
          message: `Operation "${op.id}" references undeclared permission "${op.permission}".`,
        });
      }
      opsByEndpoint.set(op.endpoint, op);
    }
  }

  for (const page of pages) {
    if (page.vocabVersion > protocol.uiVocabVersion) {
      violations.push({
        file: `specs/pages/${page.id}.yaml`,
        rule: 'page-exceeds-protocol-vocab',
        message: `Page "${page.id}" requires vocabVersion ${page.vocabVersion}, exceeding protocol.yaml uiVocabVersion ${protocol.uiVocabVersion}.`,
      });
    }
    for (const widget of page.widgets) {
      if (widget.type === 'ui-node') {
        for (const region of collectUiRegions(widget.root)) {
          const declared = opsByEndpoint.get(region.endpoint);
          if (!declared) {
            violations.push({
              file: `specs/pages/${page.id}.yaml`,
              rule: 'ui-node-region-contract-required',
              message: `Region "${region.id}" targets "${region.endpoint}", which is not declared in specs/contracts/*.contract.yaml.`,
            });
            continue;
          }
          if (declared.protocol !== region.protocol) {
            violations.push({
              file: `specs/pages/${page.id}.yaml`,
              rule: 'protocol-mismatch',
              message: `Region "${region.id}" uses protocol "${region.protocol}", but contract "${declared.id}" mandates "${declared.protocol}".`,
            });
          }
          if (declared.protocol === 'grpc-web' && (declared.service !== region.service || declared.rpcMethod !== region.rpcMethod)) {
            violations.push({
              file: `specs/pages/${page.id}.yaml`,
              rule: 'grpc-signature-mismatch',
              message: `Region "${region.id}" gRPC signature (${region.service}/${region.rpcMethod}) does not match contract (${declared.service}/${declared.rpcMethod}).`,
            });
          }
          if (declared.protocol === 'navree-api' && declared.operationId !== region.operationId) {
            violations.push({
              file: `specs/pages/${page.id}.yaml`,
              rule: 'navree-operation-mismatch',
              message: `Region "${region.id}" operationId "${region.operationId ?? ''}" does not match contract "${declared.operationId ?? ''}".`,
            });
          }
        }
      }
    }
  }

  return violations;
}
