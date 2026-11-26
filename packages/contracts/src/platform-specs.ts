import { z } from 'zod';
import { COMPONENT_CONTRACTS } from './component-matrix';
import type { DomainContractSpec, ProtocolSpec, ProtocolViolation } from './protocol-spec';
import type { PageSpec } from './dsl-schema';

/**
 * L0 — Full-Stack Multi-YAML Schemas (Tiers 1, 2, 4, 5)
 *
 * Mechanically validates:
 *  - Tier 1: `specs/system.yaml` (environments, budgets, locales, security, release policy)
 *  - Tier 2: `specs/architecture.yaml` (L0-L6 frontend DAG, 3-layer backend, topology, bans)
 *  - Tier 4: `specs/components.yaml` (design tokens + component quality/reuse contracts)
 *  - Tier 5: `specs/modules/*.module.yaml` (DB tables, 3-layer backend, frontend route, verification)
 */

export const SystemSpecSchema = z.object({
  systemId: z.string().min(1),
  name: z.string().min(1),
  organization: z.string().min(1),
  version: z.string().min(1),
  protocolVersion: z.string().min(1),
  uiVocabVersion: z.number().int().min(1),
  environments: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        webUrl: z.string().url(),
        apiUrl: z.string().url(),
        region: z.string().min(1),
        tier: z.enum(['development', 'staging', 'production']),
      }),
    )
    .min(1),
  budgets: z.object({
    reactEntryMaxKb: z.number().positive(),
    vueEntryMaxKb: z.number().positive(),
    chartChunkMaxKb: z.number().positive(),
    geoAtlasLazyMaxKb: z.number().positive(),
    mobileViewportPx: z.number().int().min(320),
    mobileMaxOverflowPx: z.number().int().min(0),
    minTouchTargetPx: z.number().int().min(24),
    wcagMinContrast: z.number().min(4.5),
    apiP95Ms: z.number().positive(),
  }),
  locales: z.object({
    defaultLocale: z.string().min(2),
    supported: z.array(z.string().min(2)).min(1),
    rtlLocales: z.array(z.string().min(2)),
    defaultTimeZone: z.string().min(1),
    userTextBidiIsolation: z.boolean(),
  }),
  security: z.object({
    multiTenantKeys: z.array(z.string().min(1)).min(1),
    softDeleteColumn: z.string().min(1),
    zeroThirdPartyUiDeps: z.boolean(),
    bannedThirdPartyUiCount: z.number().int().min(1),
    sandboxUntrustedHtml: z.boolean(),
    forbidInlineEval: z.boolean(),
    auditLogRetentionDays: z.number().int().min(30),
    encryptionInTransit: z.string().min(1),
  }),
  releasePolicy: z.object({
    trunkBranch: z.string().min(1),
    stagingBranch: z.string().min(1),
    requireStagingBeforeProd: z.boolean(),
    protocolChangesFirst: z.boolean(),
    requiredGates: z.array(z.string().min(1)).min(1),
  }),
});
export type SystemSpec = z.infer<typeof SystemSpecSchema>;

export const ArchitectureSpecSchema = z.object({
  architectureVersion: z.string().min(1),
  dualTargetParity: z.object({
    enabled: z.boolean(),
    targets: z.array(z.string().min(1)).min(1),
    sharedCorePackage: z.string().min(1),
    compilerPackage: z.string().min(1),
    dependencyGatePackage: z.string().min(1),
  }),
  frontendLayers: z
    .array(
      z.object({
        id: z.enum(['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6']),
        name: z.string().min(1),
        path: z.string().min(1),
        allowedImports: z.array(z.string().min(1)).min(1),
        forbidSiblingImports: z.boolean(),
        maxLinesPerFile: z.number().int().positive(),
        responsibilities: z.array(z.string().min(1)).min(1),
      }),
    )
    .length(7),
  backendLayers: z
    .array(
      z.object({
        id: z.enum(['transport', 'service', 'repository']),
        name: z.string().min(1),
        allowedDependencies: z.array(z.string().min(1)).min(1),
        forbidBusinessLogic: z.boolean(),
        responsibilities: z.array(z.string().min(1)).min(1),
      }),
    )
    .length(3),
  runtimeTopology: z.object({
    services: z
      .array(z.object({ id: z.string().min(1), runtime: z.string().min(1), role: z.string().min(1) }))
      .min(1),
  }),
  antiShortcutBans: z.array(z.string().min(1)).min(1),
});
export type ArchitectureSpec = z.infer<typeof ArchitectureSpecSchema>;

export const ComponentCatalogSchema = z.object({
  catalogVersion: z.string().min(1),
  totalMirroredBlocks: z.number().int().positive(),
  designTokens: z.object({
    cssSource: z.string().min(1),
    themeEngine: z.string().min(1),
    presets: z.array(z.string().min(1)).min(1),
    requiredSemanticVars: z.array(z.string().startsWith('--hf-')).min(1),
  }),
  components: z
    .array(
      z.object({
        name: z.string().min(1),
        layer: z.enum(['L1', 'L2', 'L3', 'L4', 'L5']),
        uiNodeKind: z.string().optional(),
        minHeightPx: z.number().int().min(12),
        responsiveContract: z.string().min(1),
        a11yPattern: z.string().min(1),
        visualQualityRules: z.array(z.string().min(1)).min(1),
      }),
    )
    .min(1),
});
export type ComponentCatalogSpec = z.infer<typeof ComponentCatalogSchema>;

export const ModuleSpecSchema = z.object({
  moduleId: z.string().min(1),
  name: z.string().min(1),
  version: z.string().min(1),
  owner: z.string().min(1),
  status: z.enum(['planned', 'verified-poc', 'staging', 'production']),
  references: z.object({
    protocolFile: z.string().min(1),
    contractFile: z.string().min(1),
    pageFile: z.string().min(1),
    migrationFile: z.string().optional(),
  }),
  database: z.object({
    engine: z.string().min(1),
    tenantColumns: z.array(z.string().min(1)).min(1),
    tables: z
      .array(
        z.object({
          name: z.string().min(1),
          primaryKey: z.string().min(1),
          softDeleteColumn: z.string().min(1),
          indexes: z.array(z.string().min(1)),
          columns: z.array(z.object({ name: z.string().min(1), type: z.string().min(1), nullable: z.boolean() })).min(1),
        }),
      )
      .min(1),
  }),
  backend: z.object({
    architectureStyle: z.string().min(1),
    referenceImplementation: z.object({
      repository: z.string().min(1),
      service: z.string().min(1),
      transport: z.string().min(1),
    }),
    productionTargetPath: z.string().min(1),
    protocolsExposed: z.array(z.string().min(1)).min(1),
    permissionsEnforced: z.array(z.string().min(1)).min(1),
    invariantsEnforced: z.array(z.string().min(1)).min(1),
    backgroundJobs: z.array(z.object({ id: z.string().min(1), schedule: z.string().min(1), queue: z.string().min(1), description: z.string().min(1) })),
  }),
  frontend: z.object({
    route: z.string().startsWith('/'),
    compositionMode: z.string().min(1),
    zeroHandwrittenPageCode: z.boolean(),
    blocksUsed: z.array(z.string().min(1)).min(1),
  }),
  verification: z.object({
    unitTestSuite: z.string().min(1),
    protocolGate: z.string().min(1),
    e2eChecks: z.array(z.string().min(1)).min(1),
    visualProofScreenshots: z.array(z.string().min(1)).min(1),
  }),
});
export type ModuleSpec = z.infer<typeof ModuleSpecSchema>;

/** Cross-validates ALL 8 YAML tiers against `COMPONENT_MATRIX`, `protocol.yaml`, `contracts`, and `pages`. */
export function validatePlatformSpecs(args: {
  system: SystemSpec;
  architecture: ArchitectureSpec;
  protocol: ProtocolSpec;
  components: ComponentCatalogSpec;
  modules: readonly ModuleSpec[];
  contracts: readonly DomainContractSpec[];
  pages: readonly PageSpec[];
}): ProtocolViolation[] {
  const violations: ProtocolViolation[] = [];
  const { system, architecture, protocol, components, modules, contracts, pages } = args;

  if (system.protocolVersion !== protocol.protocolVersion) {
    violations.push({
      file: 'specs/system.yaml',
      rule: 'system-protocol-version-match',
      message: `system.yaml protocolVersion (${system.protocolVersion}) !== protocol.yaml (${protocol.protocolVersion}).`,
    });
  }
  if (system.uiVocabVersion !== protocol.uiVocabVersion) {
    violations.push({
      file: 'specs/system.yaml',
      rule: 'system-vocab-version-match',
      message: `system.yaml uiVocabVersion (${system.uiVocabVersion}) !== protocol.yaml (${protocol.uiVocabVersion}).`,
    });
  }
  if (!system.security.zeroThirdPartyUiDeps || !system.releasePolicy.protocolChangesFirst) {
    violations.push({
      file: 'specs/system.yaml',
      rule: 'system-core-laws',
      message: 'system.yaml must keep zeroThirdPartyUiDeps=true and protocolChangesFirst=true.',
    });
  }

  const transportLayer = architecture.backendLayers.find((l) => l.id === 'transport');
  if (!transportLayer?.forbidBusinessLogic) {
    violations.push({
      file: 'specs/architecture.yaml',
      rule: 'backend-transport-thin',
      message: 'Backend transport layer must set forbidBusinessLogic: true.',
    });
  }

  const matrixByName = new Map(COMPONENT_CONTRACTS.map((c) => [c.id, c]));
  if (components.totalMirroredBlocks !== COMPONENT_CONTRACTS.length) {
    violations.push({
      file: 'specs/components.yaml',
      rule: 'catalog-matrix-count-match',
      message: `components.yaml declares totalMirroredBlocks=${components.totalMirroredBlocks}, but COMPONENT_CONTRACTS has ${COMPONENT_CONTRACTS.length}.`,
    });
  }
  for (const comp of components.components) {
    const hit = matrixByName.get(comp.name);
    if (!hit) {
      violations.push({
        file: 'specs/components.yaml',
        rule: 'catalog-component-registered',
        message: `Component "${comp.name}" is listed in components.yaml but missing from COMPONENT_MATRIX.`,
      });
    } else if (hit.layer !== comp.layer) {
      violations.push({
        file: 'specs/components.yaml',
        rule: 'catalog-layer-match',
        message: `Component "${comp.name}" layer "${comp.layer}" !== COMPONENT_MATRIX layer "${hit.layer}".`,
      });
    }
  }

  const contractsByDomain = new Map(contracts.map((c) => [c.domain, c]));
  const pagesByRoute = new Map(pages.map((p) => [p.route, p]));

  for (const mod of modules) {
    const file = `specs/modules/${mod.moduleId}.module.yaml`;
    const contract = contractsByDomain.get(mod.moduleId);
    if (!contract) {
      violations.push({ file, rule: 'module-contract-exists', message: `Module "${mod.moduleId}" has no matching specs/contracts/${mod.moduleId}.contract.yaml.` });
    } else {
      const cPerms = new Set(contract.permissions.map((p) => p.id));
      for (const perm of mod.backend.permissionsEnforced) {
        if (!cPerms.has(perm)) {
          violations.push({ file, rule: 'module-permission-in-contract', message: `Module "${mod.moduleId}" enforces "${perm}" missing from its contract.` });
        }
      }
      const cInvs = new Set(contract.businessInvariants.map((i) => i.id));
      for (const inv of mod.backend.invariantsEnforced) {
        if (!cInvs.has(inv)) {
          violations.push({ file, rule: 'module-invariant-in-contract', message: `Module "${mod.moduleId}" lists "${inv}" missing from its contract.` });
        }
      }
    }
    if (!pagesByRoute.has(mod.frontend.route)) {
      violations.push({ file, rule: 'module-page-route-exists', message: `Module "${mod.moduleId}" frontend route "${mod.frontend.route}" does not exist in specs/pages/*.yaml.` });
    }
    for (const blk of mod.frontend.blocksUsed) {
      if (!matrixByName.has(blk)) {
        violations.push({ file, rule: 'module-block-registered', message: `Module "${mod.moduleId}" references unregistered block "${blk}".` });
      }
    }
  }

  return violations;
}
