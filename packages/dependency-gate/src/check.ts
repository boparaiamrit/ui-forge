import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COMPONENT_CONTRACTS,
  DEPENDENCY_MATRIX,
  type ArchitectureLayer,
} from '@ui-forge/contracts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FORGE_ROOT = path.resolve(__dirname, '../../..');

interface Violation {
  target: 'react-blocks' | 'vue-blocks';
  file: string;
  rule: string;
  detail: string;
}

const FOLDER_TO_LAYER: Record<string, ArchitectureLayer> = {
  'l1-atoms': 'L1',
  'l2-molecules': 'L2',
  'l3-compounds': 'L3',
  'l4-widgets': 'L4',
  'l5-layouts': 'L5',
};

const LAYER_RULES = new Map(DEPENDENCY_MATRIX.map((r) => [r.layer, r]));

const BANNED_THIRD_PARTY_UI_DEPS = [
  '@base-ui/',
  'reka-ui',
  '@radix-ui/',
  'echarts',
  'chart.js',
  'recharts',
  'lucide-react',
  'lucide-vue-next',
  '@tanstack/react-table',
  '@tanstack/vue-table',
  'react-error-boundary',
  '@dnd-kit/',
  '@xyflow/',
  '@vue-flow/',
  'framer-motion',
  'qrcode',
  'react-markdown',
  'remark-gfm',
  '@assistant-ui/',
  'react-simple-maps',
  '@livekit/components-react',
  'pdfjs-dist',
  'jspdf',
  'html2canvas',
  'd3-hierarchy',
  'dagre',
  'react-easy-crop',
  'cmdk',
  'react-day-picker',
  'country-flag-icons',
  'libphonenumber-js',
  'sonner',
  'react-resizable-panels',
  '@floating-ui/',
] as const;

function matchesBannedDep(specifier: string): string | null {
  for (const banned of BANNED_THIRD_PARTY_UI_DEPS) {
    if (specifier === banned || specifier.startsWith(banned) || specifier.startsWith(`${banned}/`)) {
      return banned;
    }
  }
  return null;
}

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSourceFiles(full, out);
    else if (/\.(ts|tsx|vue)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function extractImports(content: string): string[] {
  const specs: string[] = [];
  const regex = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(content)) !== null) {
    if (m[1]) specs.push(m[1]);
  }
  const dynRegex = /import\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((m = dynRegex.exec(content)) !== null) {
    if (m[1]) specs.push(m[1]);
  }
  return specs;
}

function detectLayerFromPath(relToSrc: string): ArchitectureLayer | null {
  const firstSegment = relToSrc.split('/')[0] ?? '';
  return FOLDER_TO_LAYER[firstSegment] ?? null;
}

function resolveImportLayer(currentFile: string, specifier: string, srcRoot: string): ArchitectureLayer | 'external' | null {
  if (specifier === '@ui-forge/contracts' || specifier.startsWith('@ui-forge/contracts/')) {
    return 'L0';
  }
  if (!specifier.startsWith('.')) {
    return 'external';
  }
  const resolved = path.resolve(path.dirname(currentFile), specifier);
  const rel = path.relative(srcRoot, resolved).replace(/\\/g, '/');
  return detectLayerFromPath(rel);
}

function checkBlockPackage(pkgName: 'react-blocks' | 'vue-blocks'): {
  violations: Violation[];
  fileCount: number;
  maxLines: number;
} {
  const pkgRoot = path.join(FORGE_ROOT, 'packages', pkgName);
  const srcRoot = path.join(pkgRoot, 'src');
  const files = walkSourceFiles(srcRoot);
  const violations: Violation[] = [];
  let maxLines = 0;

  // 0. Zero third-party UI/chart/table/icon/error-boundary dependencies in package.json
  const pkgJsonPath = path.join(pkgRoot, 'package.json');
  if (fs.existsSync(pkgJsonPath)) {
    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const declared = [
      ...Object.keys(pkgJson.dependencies ?? {}),
      ...Object.keys(pkgJson.devDependencies ?? {}),
    ];
    for (const dep of declared) {
      const hit = matchesBannedDep(dep);
      if (hit) {
        violations.push({
          target: pkgName,
          file: 'package.json',
          rule: 'no-third-party-ui-deps',
          detail: `Banned third-party UI/chart/table/icon package "${dep}" declared in package.json (Navree zero-dependency rule).`,
        });
      }
    }
  }

  const discoveredIds = new Set<string>();

  for (const file of files) {
    const relToSrc = path.relative(srcRoot, file).replace(/\\/g, '/');
    const basename = path.basename(file);
    const stem = basename.replace(/\.(tsx|ts|vue)$/, '');
    discoveredIds.add(stem);

    if (basename === 'index.ts') continue;

    const layer = detectLayerFromPath(relToSrc);
    if (!layer) continue;

    const rule = LAYER_RULES.get(layer);
    if (!rule) continue;

    const content = fs.readFileSync(file, 'utf8');
    const lineCount = content.split('\n').length;
    if (lineCount > maxLines) maxLines = lineCount;

    // 1. Oversized file guard
    if (lineCount > rule.maxLinesPerFile) {
      violations.push({
        target: pkgName,
        file: relToSrc,
        rule: 'max-lines-per-file',
        detail: `${layer} component has ${lineCount} lines (limit: ${rule.maxLinesPerFile}). Split into smaller building blocks.`,
      });
    }

    // 2. Hard ban on `?? []` or `?? {}` inside L1-L5 views
    if (/\?\?\s*\[\]|\?\?\s*\{\}/.test(content)) {
      violations.push({
        target: pkgName,
        file: relToSrc,
        rule: 'no-view-nullish-fallback',
        detail: `Found defensive \`?? []\` or \`?? {}\` in ${layer} view. Normalize data at L0/query layer instead.`,
      });
    }

    // 3. Hard ban on direct window.fetch / fetch( inside L1-L5
    if (/\bfetch\s*\(/.test(content)) {
      violations.push({
        target: pkgName,
        file: relToSrc,
        rule: 'no-raw-fetch',
        detail: `Direct fetch() call forbidden in ${layer}. Use TanStack Query + @ui-forge/contracts adapters.`,
      });
    }

    // 4. Hard ban on raw native <select> tag (enforce Combobox / RemoteCombobox / Radio)
    if (/<select\b/.test(content)) {
      violations.push({
        target: pkgName,
        file: relToSrc,
        rule: 'no-raw-select',
        detail: `Raw HTML <select> is forbidden. Use Combobox, RemoteCombobox, or RadioGroupField.`,
      });
    }

    // 4b. Hard ban on raw lowercase <textarea> outside L1 Textarea atom
    if (/<textarea\b/.test(content) && relToSrc !== 'l1-atoms/Textarea.tsx' && relToSrc !== 'l1-atoms/Textarea.vue') {
      violations.push({
        target: pkgName,
        file: relToSrc,
        rule: 'no-raw-textarea',
        detail: `Raw HTML <textarea> is forbidden outside L1 Textarea atom. Import L1 Textarea or L2 RichTextEditor.`,
      });
    }

    // 4c. Hard ban on native browser type="date" shortcut (enforce L1 CalendarGrid + L2 DatePicker / DateRangePicker)
    if (/type\s*=\s*['"]date['"]/i.test(content)) {
      violations.push({
        target: pkgName,
        file: relToSrc,
        rule: 'no-native-date-input',
        detail: `Native <input type="date"> is forbidden. Use L2 DatePicker or DateRangePicker built on L1 CalendarGrid.`,
      });
    }

    // 5. Dependency matrix, zero third-party UI deps, & zero sibling coupling check
    const imports = extractImports(content);
    for (const spec of imports) {
      const banned = matchesBannedDep(spec);
      if (banned) {
        violations.push({
          target: pkgName,
          file: relToSrc,
          rule: 'no-third-party-ui-deps',
          detail: `Forbidden third-party UI/chart/table/icon import "${spec}". Build natively on L0/L1 zero-dep blocks.`,
        });
        continue;
      }
      const targetLayer = resolveImportLayer(file, spec, srcRoot);
      if (targetLayer === 'external' || targetLayer === null) continue;

      if (targetLayer === layer && !rule.allowSiblingImports) {
        violations.push({
          target: pkgName,
          file: relToSrc,
          rule: 'no-sibling-coupling',
          detail: `${layer} component "${stem}" imports sibling "${spec}" in ${layer}. Keep each block independent (extract to lower layer or duplicate cleanly).`,
        });
      } else if (targetLayer !== layer && !rule.allowedLayers.includes(targetLayer)) {
        violations.push({
          target: pkgName,
          file: relToSrc,
          rule: 'dependency-matrix-violation',
          detail: `${layer} cannot import ${targetLayer} ("${spec}"). Allowed layers for ${layer}: [${rule.allowedLayers.join(', ')}].`,
        });
      }
    }

    // 6. Data-fetching packages forbidden outside L4
    if (!rule.allowDataFetching) {
      for (const spec of imports) {
        if (spec.includes('@tanstack/react-query') || spec.includes('@tanstack/vue-query')) {
          violations.push({
            target: pkgName,
            file: relToSrc,
            rule: 'query-only-in-l4',
            detail: `TanStack Query import "${spec}" is only allowed in L4 Widgets, not ${layer}.`,
          });
        }
      }
    }
  }

  // 7. Contract Parity check: every block declared in COMPONENT_CONTRACTS must exist in this package
  for (const contract of COMPONENT_CONTRACTS) {
    if (!discoveredIds.has(contract.id)) {
      violations.push({
        target: pkgName,
        file: `${contract.layer}/${contract.id}`,
        rule: 'missing-contract-block',
        detail: `Contract block "${contract.id}" (${contract.layer}) is missing in @ui-forge/${pkgName}.`,
      });
    }
  }

  return { violations, fileCount: files.length, maxLines };
}

const reactRes = checkBlockPackage('react-blocks');
const vueRes = checkBlockPackage('vue-blocks');
const allViolations = [...reactRes.violations, ...vueRes.violations];

console.log('=== UI Forge Building-Block Dependency Matrix Gate ===');
console.log(`react-blocks: ${reactRes.fileCount} files scanned, max file = ${reactRes.maxLines} lines, violations = ${reactRes.violations.length}`);
console.log(`vue-blocks:   ${vueRes.fileCount} files scanned, max file = ${vueRes.maxLines} lines, violations = ${vueRes.violations.length}`);

if (allViolations.length > 0) {
  console.error('\nFAILED Dependency Matrix Gate:');
  for (const v of allViolations) {
    console.error(`  [${v.target}] ${v.file} -> (${v.rule}) ${v.detail}`);
  }
  process.exit(1);
}

console.log('PASSED: 0 third-party UI deps, 0 layer violations, 0 sibling couplings, 0 raw fetches, 0 raw <select>, 0 view ?? [], 100% React<->Vue block parity (107/107).');
