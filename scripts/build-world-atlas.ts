/**
 * Reproducible build-time generator:
 * Fetches Public Domain (CC0) Natural Earth 110m Admin-0 Countries GeoJSON,
 * projects coordinates with the Natural Earth I pseudocylindrical projection
 * (Šavrič, Patterson, Jenny 2011), applies gentle Douglas-Peucker simplification,
 * and writes zero-dependency static SVG path data to packages/contracts/src/world-atlas-data.ts.
 *
 * Run: pnpm exec tsx scripts/build-world-atlas.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const SOURCE_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson';

// Natural Earth I projection polynomials (radians)
const A0 = 0.8707;
const A1 = -0.131979;
const A2 = -0.013791;
const A3 = 0.003971;
const A4 = -0.001529;
const B0 = 1.007226;
const B1 = 0.015085;
const B2 = -0.044475;
const B3 = 0.028874;
const B4 = -0.005916;

function projectNaturalEarth(lonDeg: number, latDeg: number): [number, number] {
  const lam = (lonDeg * Math.PI) / 180;
  const phi = (Math.max(-60, Math.min(84, latDeg)) * Math.PI) / 180;
  const phi2 = phi * phi;
  const phi4 = phi2 * phi2;
  const xRaw = lam * (A0 + phi2 * (A1 + phi2 * (A2 + phi4 * (A3 + phi2 * A4))));
  const yRaw = phi * (B0 + phi2 * (B1 + phi4 * (B2 + phi2 * (B3 + phi2 * B4))));
  // Map xRaw in [-2.735, 2.735], yRaw in [-1.05, 1.42] -> viewBox 1000x480
  const x = 500 + xRaw * 176;
  const y = 278 - yRaw * 176;
  return [x, y];
}

function pointSegDist(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (dx === 0 && dy === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function simplifyDP(pts: [number, number][], eps: number): [number, number][] {
  if (pts.length <= 3) return pts;
  let maxD = 0;
  let idx = 0;
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointSegDist(pts[i]!, first, last);
    if (d > maxD) {
      maxD = d;
      idx = i;
    }
  }
  if (maxD > eps) {
    const left = simplifyDP(pts.slice(0, idx + 1), eps);
    const right = simplifyDP(pts.slice(idx), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

function ringArea(pts: [number, number][]): number {
  let area = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(area) / 2;
}

function ringCentroid(pts: [number, number][]): [number, number] {
  let cx = 0;
  let cy = 0;
  let signed = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const cross = x0 * y1 - x1 * y0;
    signed += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(signed) < 1e-6) {
    const sx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const sy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return [sx, sy];
  }
  return [cx / (3 * signed), cy / (3 * signed)];
}

function r1(n: number): string {
  return (Math.round(n * 10) / 10).toString();
}

function ringToSvgPath(coords: number[][]): { d: string; area: number; centroid: [number, number] } | null {
  const projected: [number, number][] = coords.map(([lon, lat]) => projectNaturalEarth(lon!, lat!));
  // Split polygons that cross the antimeridian (large X jump) cleanly
  let hasAntimeridianJump = false;
  for (let i = 1; i < projected.length; i++) {
    if (Math.abs(projected[i]![0] - projected[i - 1]![0]) > 420) {
      hasAntimeridianJump = true;
      break;
    }
  }
  if (hasAntimeridianJump) return null;

  const simp = simplifyDP(projected, 0.55);
  if (simp.length < 3) return null;
  const area = ringArea(simp);
  if (area < 0.8) return null;

  const d =
    `M${r1(simp[0]![0])} ${r1(simp[0]![1])}` +
    simp
      .slice(1)
      .map((p) => `L${r1(p[0])} ${r1(p[1])}`)
      .join('') +
    'Z';
  return { d, area, centroid: ringCentroid(simp) };
}

function buildGlobeOutline(): string {
  const pts: [number, number][] = [];
  for (let lat = -58; lat <= 84; lat += 4) pts.push(projectNaturalEarth(-180, lat));
  for (let lon = -180; lon <= 180; lon += 10) pts.push(projectNaturalEarth(lon, 84));
  for (let lat = 84; lat >= -58; lat -= 4) pts.push(projectNaturalEarth(180, lat));
  for (let lon = 180; lon >= -180; lon -= 10) pts.push(projectNaturalEarth(lon, -58));
  return (
    `M${r1(pts[0]![0])} ${r1(pts[0]![1])}` +
    pts
      .slice(1)
      .map((p) => `L${r1(p[0])} ${r1(p[1])}`)
      .join('') +
    'Z'
  );
}

function buildGraticules(): string[] {
  const paths: string[] = [];
  for (const lat of [-40, -20, 0, 20, 40, 60]) {
    const pts: [number, number][] = [];
    for (let lon = -180; lon <= 180; lon += 10) pts.push(projectNaturalEarth(lon, lat));
    paths.push(`M${r1(pts[0]![0])} ${r1(pts[0]![1])}` + pts.slice(1).map((p) => `L${r1(p[0])} ${r1(p[1])}`).join(''));
  }
  for (const lon of [-120, -60, 0, 60, 120]) {
    const pts: [number, number][] = [];
    for (let lat = -58; lat <= 84; lat += 6) pts.push(projectNaturalEarth(lon, lat));
    paths.push(`M${r1(pts[0]![0])} ${r1(pts[0]![1])}` + pts.slice(1).map((p) => `L${r1(p[0])} ${r1(p[1])}`).join(''));
  }
  return paths;
}

const ISO_FIX: Record<string, string> = {
  FRA: 'FR',
  NOR: 'NO',
  KOS: 'XK',
  SOL: 'SO',
  CYN: 'CY',
};

async function main() {
  console.log(`Fetching Natural Earth 110m countries from ${SOURCE_URL}...`);
  const res = await fetch(SOURCE_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching Natural Earth GeoJSON`);
  const fc = (await res.json()) as {
    features: Array<{
      properties: Record<string, string | number | null>;
      geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: any };
    }>;
  };

  const byCode = new Map<string, { code: string; name: string; paths: string[]; bestArea: number; cx: number; cy: number }>();

  for (const feat of fc.features) {
    const props = feat.properties;
    const rawIso = String(props['ISO_A2'] ?? '-99');
    const ehIso = String(props['ISO_A2_EH'] ?? '-99');
    const adm0 = String(props['ADM0_A3'] ?? '');
    const code = rawIso !== '-99' ? rawIso : ehIso !== '-99' ? ehIso : (ISO_FIX[adm0] ?? adm0.slice(0, 2));
    if (!code || code === 'AQ' || code === '-9') continue; // Skip Antarctica

    const name = String(props['NAME_LONG'] ?? props['NAME'] ?? code);
    const polys: number[][][][] =
      feat.geometry.type === 'Polygon' ? [feat.geometry.coordinates] : feat.geometry.coordinates;

    for (const poly of polys) {
      const outer = poly[0];
      if (!outer) continue;
      const converted = ringToSvgPath(outer);
      if (!converted) continue;

      const existing = byCode.get(code);
      if (existing) {
        existing.paths.push(converted.d);
        if (converted.area > existing.bestArea) {
          existing.bestArea = converted.area;
          existing.cx = converted.centroid[0];
          existing.cy = converted.centroid[1];
        }
      } else {
        byCode.set(code, {
          code,
          name,
          paths: [converted.d],
          bestArea: converted.area,
          cx: converted.centroid[0],
          cy: converted.centroid[1],
        });
      }
    }
  }

  // Ensure Singapore (microstate omitted by 110m) is included cleanly with an accurate marker polygon
  if (!byCode.has('SG')) {
    const [sx, sy] = projectNaturalEarth(103.82, 1.35);
    byCode.set('SG', {
      code: 'SG',
      name: 'Singapore',
      paths: [`M${r1(sx - 4)} ${r1(sy - 3)}L${r1(sx + 4)} ${r1(sy - 3)}L${r1(sx + 4)} ${r1(sy + 3)}L${r1(sx - 4)} ${r1(sy + 3)}Z`],
      bestArea: 24,
      cx: sx,
      cy: sy,
    });
  }

  const countries = [...byCode.values()]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((c) => ({
      code: c.code,
      name: c.name,
      cx: Math.round(c.cx * 10) / 10,
      cy: Math.round(c.cy * 10) / 10,
      path: c.paths.join(' '),
    }));

  const globeOutline = buildGlobeOutline();
  const graticules = buildGraticules();

  const lines = [
    '/**',
    ' * L0 — Natural Earth 110m World Atlas Static SVG Geometry (Public Domain / CC0)',
    ' * Projected with Natural Earth I (Šavrič, Patterson, Jenny 2011) into viewBox="0 0 1000 480".',
    ' * Generated by scripts/build-world-atlas.ts — ZERO third-party runtime dependencies.',
    ' */',
    '',
    'export interface GeoRegionShape {',
    '  code: string;',
    '  name: string;',
    '  cx: number;',
    '  cy: number;',
    '  path: string;',
    '}',
    '',
    `export const WORLD_GLOBE_OUTLINE = ${JSON.stringify(globeOutline)};`,
    `export const WORLD_GRATICULES: readonly string[] = ${JSON.stringify(graticules)};`,
    'export const WORLD_GEO_REGIONS: readonly GeoRegionShape[] = [',
    ...countries.map((c) => `  ${JSON.stringify(c)},`),
    '];',
    '',
  ];

  const outPath = path.resolve(process.cwd(), 'packages/contracts/src/world-atlas-data.ts');
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  const bytes = Buffer.byteLength(lines.join('\n'), 'utf8');
  console.log(`Generated ${countries.length} Natural Earth countries -> ${outPath} (${lines.length} lines, ${(bytes / 1024).toFixed(1)} kB)`);
}

void main();
