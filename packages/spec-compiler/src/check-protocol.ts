import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import {
  ArchitectureSpecSchema,
  ComponentCatalogSchema,
  DomainContractSchema,
  IntegrationsSpecSchema,
  MigrationManifestSchema,
  ModuleSpecSchema,
  ModuleStoriesSpecSchema,
  PageSpecSchema,
  ProtocolSpecSchema,
  ScalingSpecSchema,
  SystemSpecSchema,
  validateGovernanceSpecs,
  validatePlatformSpecs,
  validateProtocolConformance,
  type DomainContractSpec,
  type ModuleSpec,
  type ModuleStoriesSpec,
  type PageSpec,
} from '@ui-forge/contracts';

/**
 * Full-Stack 10-Tier Multi-YAML Structure Validator (`pnpm run check:protocol`)
 *
 * Phase 2 of the War-Room Strategy:
 * Validates EVERY YAML tier before any backend or frontend code runs:
 *   1. specs/system.yaml
 *   2. specs/architecture.yaml
 *   3. specs/protocol.yaml
 *   4. specs/components.yaml
 *   5. specs/scaling.yaml
 *   6. specs/integrations.yaml (DFS cycle + hierarchy check!)
 *   7. specs/modules/*.module.yaml
 *   8. specs/contracts/*.contract.yaml
 *   9. specs/stories/*.stories.yaml (100% PASS + MUST-REJECT coverage!)
 *  10. specs/pages/*.yaml (+ app.yaml + optional migrations/*.yaml)
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPECS_DIR = path.resolve(__dirname, '../../../specs');

function loadYaml(filePath: string): unknown {
  return yaml.load(fs.readFileSync(filePath, 'utf8'));
}

function requireFile(relPath: string): string {
  const full = path.join(SPECS_DIR, relPath);
  if (!fs.existsSync(full)) {
    console.error(`[check:protocol] FAIL — Missing required specs/${relPath}`);
    process.exit(1);
  }
  return full;
}

function listYamlFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath)
    .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml') || f.endsWith('.json'))
    .sort()
    .map((f) => path.join(dirPath, f));
}

function main() {
  const system = SystemSpecSchema.parse(loadYaml(requireFile('system.yaml')));
  const architecture = ArchitectureSpecSchema.parse(loadYaml(requireFile('architecture.yaml')));
  const protocol = ProtocolSpecSchema.parse(loadYaml(requireFile('protocol.yaml')));
  const components = ComponentCatalogSchema.parse(loadYaml(requireFile('components.yaml')));
  const scaling = ScalingSpecSchema.parse(loadYaml(requireFile('scaling.yaml')));
  const integrations = IntegrationsSpecSchema.parse(loadYaml(requireFile('integrations.yaml')));

  const modules: ModuleSpec[] = listYamlFiles(path.join(SPECS_DIR, 'modules')).map((f) =>
    ModuleSpecSchema.parse(loadYaml(f)),
  );
  const contracts: DomainContractSpec[] = listYamlFiles(path.join(SPECS_DIR, 'contracts')).map((f) =>
    DomainContractSchema.parse(loadYaml(f)),
  );
  const stories: ModuleStoriesSpec[] = listYamlFiles(path.join(SPECS_DIR, 'stories')).map((f) =>
    ModuleStoriesSpecSchema.parse(loadYaml(f)),
  );
  const migrationFiles = listYamlFiles(path.join(SPECS_DIR, 'migrations'));
  for (const mf of migrationFiles) MigrationManifestSchema.parse(loadYaml(mf));

  const pages: PageSpec[] = listYamlFiles(path.join(SPECS_DIR, 'pages')).map((f) =>
    PageSpecSchema.parse(loadYaml(f)),
  );

  const violations = [
    ...validateProtocolConformance(protocol, contracts, pages),
    ...validatePlatformSpecs({ system, architecture, protocol, components, modules, contracts, pages }),
    ...validateGovernanceSpecs({ scaling, integrations, stories, contracts }),
  ];

  if (violations.length > 0) {
    console.error(`[check:protocol] FAIL — ${violations.length} multi-YAML governance violation(s):`);
    for (const v of violations) console.error(`  - ${v.file} [${v.rule}]: ${v.message}`);
    process.exit(1);
  }

  const opCount = contracts.reduce((sum, c) => sum + c.operations.length, 0);
  const storyCount = stories.reduce((sum, s) => sum + s.stories.length, 0);
  const rejectCount = stories.reduce((sum, s) => sum + s.stories.reduce((acc, st) => acc + st.mustReject.length, 0), 0);
  console.log(
    `[check:protocol] PASS (10 YAML tiers) — system=${system.systemId} v${system.version} · protocol v${protocol.protocolVersion} · ${components.totalMirroredBlocks} blocks · ${scaling.workerSelectionMatrix.length} worker classes · ${integrations.publicFacades.length} facades (acyclic DAG) · ${modules.length} modules · ${contracts.length} contracts (${opCount} ops) · ${storyCount} stories (${rejectCount} mustReject guards) · ${pages.length} pages · ${migrationFiles.length} migrations · 0 violations`,
  );
}

main();
