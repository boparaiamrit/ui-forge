import { z } from 'zod';
import type { DomainContractSpec, ProtocolViolation } from './protocol-spec';

/**
 * L0 — Full-Stack Governance Schemas (Tiers 5, 6, 9)
 *
 * Mechanically validates:
 *  - Tier 5: `specs/scaling.yaml` (input ceilings, scaling tiers, deterministic worker selection matrix)
 *  - Tier 6: `specs/integrations.yaml` (module hierarchy tiers, public facades, DFS cycle check)
 *  - Tier 9: `specs/stories/*.stories.yaml` (executable user stories with 100% PASS + MUST-REJECT coverage)
 */

export const ScalingSpecSchema = z.object({
  scalingVersion: z.string().min(1),
  inputCeilings: z.object({
    maxJsonBodyBytes: z.number().int().positive(),
    maxMultipartUploadBytes: z.number().int().positive(),
    maxJsonNestingDepth: z.number().int().min(4).max(64),
    maxStringFieldChars: z.number().int().positive(),
    maxListPageSize: z.number().int().min(1).max(100),
    maxBulkIdsPerRequest: z.number().int().positive(),
    blockPrototypePollutionKeys: z.array(z.string().min(1)).min(1),
    blockScriptPatternsInPlainText: z.boolean(),
  }),
  scalingTiers: z
    .array(
      z.object({
        tier: z.string().min(1),
        usersRange: z.string().min(1),
        rowsPerTable: z.string().min(1),
        databaseStrategy: z.string().min(1),
        paginationStrategy: z.string().min(1),
        cacheStrategy: z.string().min(1),
        workerTopology: z.string().min(1),
      }),
    )
    .min(1),
  workerSelectionMatrix: z
    .array(
      z.object({
        executionClass: z.enum(['sync-http', 'async-queue', 'scheduled-cron', 'isolated-worker', 'sse-stream']),
        whenToUse: z.string().min(1),
        forbidWhen: z.string().min(1),
        tenantIsolationRule: z.string().min(1),
        idempotencyRequired: z.boolean(),
        maxDurationMs: z.number().int().positive(),
        retryPolicy: z.string().min(1),
      }),
    )
    .min(4),
});
export type ScalingSpec = z.infer<typeof ScalingSpecSchema>;

export const IntegrationsSpecSchema = z.object({
  integrationVersion: z.string().min(1),
  hierarchyTiers: z
    .array(
      z.object({
        tier: z.number().int().min(0),
        name: z.string().min(1),
        description: z.string().min(1),
        modules: z.array(z.string().min(1)).min(1),
      }),
    )
    .min(2),
  integrationLaws: z.object({
    forbidCircularDependencies: z.boolean(),
    forbidLowerTierImportingHigherTier: z.boolean(),
    forbidDirectCrossModuleTableReads: z.boolean(),
    requirePublicFacadeOrDomainEvent: z.boolean(),
    requireTenantContextPropagation: z.boolean(),
  }),
  publicFacades: z
    .array(
      z.object({
        id: z.string().min(1),
        ownerModule: z.string().min(1),
        tier: z.number().int().min(0),
        mode: z.enum(['sync-facade', 'grpc-facade', 'async-event']),
        description: z.string().min(1),
        inputContract: z.string().min(1),
        outputContract: z.string().min(1),
        allowedConsumers: z.array(z.string().min(1)).min(1),
      }),
    )
    .min(1),
  moduleDependencies: z
    .array(
      z.object({
        module: z.string().min(1),
        tier: z.number().int().min(0),
        dependsOn: z.array(z.string().min(1)),
        consumesFacades: z.array(z.string().min(1)),
        emitsEvents: z.array(z.string().min(1)),
        subscribesEvents: z.array(z.string().min(1)).optional(),
      }),
    )
    .min(1),
});
export type IntegrationsSpec = z.infer<typeof IntegrationsSpecSchema>;

export const ModuleStoriesSpecSchema = z.object({
  moduleId: z.string().min(1),
  contractFile: z.string().min(1),
  stories: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        actor: z.string().min(1),
        userStory: z.string().min(1),
        coveredOperations: z.array(z.string().min(1)).min(1),
        testLevels: z.array(z.string().min(1)).min(1),
        mustPass: z
          .array(z.object({ id: z.string().min(1), given: z.string().min(1), when: z.string().min(1), then: z.string().min(1) }))
          .min(1),
        mustReject: z
          .array(
            z.object({
              id: z.string().min(1),
              operation: z.string().min(1),
              attackClass: z.string().min(1),
              input: z.string().min(1),
              expectedHttpStatus: z.number().int().min(400).max(599),
              expectedGrpcStatus: z.string().optional(),
              expectedErrorCode: z.string().min(1),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});
export type ModuleStoriesSpec = z.infer<typeof ModuleStoriesSpecSchema>;

/** Mechanically verifies Scaling ceilings, Cross-Module DAG Acyclicity/Hierarchy, and 100% Story PASS + MUST-REJECT coverage. */
export function validateGovernanceSpecs(args: {
  scaling: ScalingSpec;
  integrations: IntegrationsSpec;
  stories: readonly ModuleStoriesSpec[];
  contracts: readonly DomainContractSpec[];
}): ProtocolViolation[] {
  const violations: ProtocolViolation[] = [];
  const { scaling, integrations, stories, contracts } = args;

  if (!scaling.inputCeilings.blockScriptPatternsInPlainText || scaling.inputCeilings.maxListPageSize > 100) {
    violations.push({
      file: 'specs/scaling.yaml',
      rule: 'scaling-safety-ceilings',
      message: 'scaling.yaml must enforce blockScriptPatternsInPlainText=true and maxListPageSize<=100.',
    });
  }

  // 1. Verify Cross-Module Hierarchy & DFS Cycle Freedom
  const tierByModule = new Map<string, number>();
  for (const h of integrations.hierarchyTiers) {
    for (const m of h.modules) tierByModule.set(m, h.tier);
  }
  const facadeById = new Map(integrations.publicFacades.map((f) => [f.id, f]));
  const adj = new Map<string, string[]>();

  for (const dep of integrations.moduleDependencies) {
    adj.set(dep.module, dep.dependsOn);
    const myTier = tierByModule.get(dep.module);
    if (myTier === undefined || myTier !== dep.tier) {
      violations.push({
        file: 'specs/integrations.yaml',
        rule: 'integration-tier-mismatch',
        message: `Module "${dep.module}" tier ${dep.tier} does not match hierarchyTiers (${myTier ?? 'undeclared'}).`,
      });
    }
    for (const target of dep.dependsOn) {
      const targetTier = tierByModule.get(target);
      if (targetTier === undefined) {
        violations.push({ file: 'specs/integrations.yaml', rule: 'integration-unknown-dependency', message: `Module "${dep.module}" depends on undeclared module "${target}".` });
      } else if (integrations.integrationLaws.forbidLowerTierImportingHigherTier && myTier !== undefined && targetTier > myTier) {
        violations.push({
          file: 'specs/integrations.yaml',
          rule: 'integration-hierarchy-violation',
          message: `Lower-tier module "${dep.module}" (Tier ${myTier}) cannot depend on higher-tier "${target}" (Tier ${targetTier}). Use an async domain event instead.`,
        });
      }
    }
    for (const facId of dep.consumesFacades) {
      const fac = facadeById.get(facId);
      if (!fac) {
        violations.push({ file: 'specs/integrations.yaml', rule: 'integration-unknown-facade', message: `Module "${dep.module}" consumes undeclared facade "${facId}".` });
      } else if (!fac.allowedConsumers.includes(dep.module)) {
        violations.push({ file: 'specs/integrations.yaml', rule: 'integration-facade-access', message: `Module "${dep.module}" is not in allowedConsumers for facade "${facId}".` });
      }
    }
  }

  // DFS cycle detection across moduleDependencies
  const state = new Map<string, 0 | 1 | 2>();
  const dfs = (u: string) => {
    state.set(u, 1);
    for (const v of adj.get(u) ?? []) {
      const st = state.get(v) ?? 0;
      if (st === 1) {
        violations.push({ file: 'specs/integrations.yaml', rule: 'integration-circular-dependency', message: `Circular module dependency detected involving "${u}" -> "${v}".` });
      } else if (st === 0 && adj.has(v)) {
        dfs(v);
      }
    }
    state.set(u, 2);
  };
  for (const mod of adj.keys()) {
    if ((state.get(mod) ?? 0) === 0) dfs(mod);
  }

  // 2. Verify 100% Story PASS + MUST-REJECT coverage for EVERY contracted operation
  const storiesByModule = new Map(stories.map((s) => [s.moduleId, s]));
  for (const contract of contracts) {
    const modStories = storiesByModule.get(contract.domain);
    if (!modStories) {
      violations.push({
        file: `specs/stories/${contract.domain}.stories.yaml`,
        rule: 'stories-required-per-contract',
        message: `Contract "${contract.domain}" has no executable stories file specs/stories/${contract.domain}.stories.yaml.`,
      });
      continue;
    }
    const passCoveredOps = new Set<string>();
    const rejectCoveredOps = new Set<string>();
    for (const st of modStories.stories) {
      for (const opId of st.coveredOperations) passCoveredOps.add(opId);
      for (const rej of st.mustReject) rejectCoveredOps.add(rej.operation);
    }
    for (const op of contract.operations) {
      if (!passCoveredOps.has(op.id)) {
        violations.push({
          file: `specs/stories/${contract.domain}.stories.yaml`,
          rule: 'story-pass-coverage-required',
          message: `Operation "${op.id}" has no positive User Story (coveredOperations) in specs/stories/${contract.domain}.stories.yaml.`,
        });
      }
      if (!rejectCoveredOps.has(op.id)) {
        violations.push({
          file: `specs/stories/${contract.domain}.stories.yaml`,
          rule: 'story-reject-coverage-required',
          message: `Operation "${op.id}" has no negative/adversarial mustReject case in specs/stories/${contract.domain}.stories.yaml.`,
        });
      }
    }
  }

  return violations;
}
