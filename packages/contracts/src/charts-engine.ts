/**
 * L0 — Zero-Dependency Pure SVG Chart & Data-Viz Engine (Navree charts/ architecture)
 *
 * Replaces 542 kB ECharts with deterministic, theme-token-colored, accessible SVG geometry:
 * Cartesian (Line / Area / Bar), Donut, Funnel, Gauge, Sparkline, CalendarHeatmap, and LTTB downsampling.
 */

export const CHART_SERIES_VARS = [
  'var(--hf-chart-1, #2a78d6)',
  'var(--hf-chart-2, #dc5a24)',
  'var(--hf-chart-3, #029566)',
  'var(--hf-chart-4, #b07702)',
  'var(--hf-chart-5, #ca6089)',
  'var(--hf-chart-6, #008300)',
  'var(--hf-chart-7, #6250d6)',
  'var(--hf-chart-8, #e34948)',
] as const;

export interface ChartSeriesInput {
  key: string;
  label: string;
  color?: string;
}

export interface AxisTick {
  value: number;
  label: string;
  y: number;
}

export interface CartesianSeriesGeometry {
  key: string;
  label: string;
  color: string;
  linePath: string;
  areaPath: string;
  points: { x: number; y: number; value: number; category: string }[];
  bars: { x: number; y: number; width: number; height: number; value: number; category: string }[];
}

export interface CartesianChartModel {
  width: number;
  height: number;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  categories: string[];
  xCenters: number[];
  ticks: AxisTick[];
  series: CartesianSeriesGeometry[];
  maxVal: number;
}

/** Largest-Triangle-Three-Buckets downsampling (Navree downsample.rs) for dense time-series. */
export function lttbDownsample<T extends Record<string, unknown>>(
  data: readonly T[],
  valueKey: string,
  maxPoints: number,
): T[] {
  if (data.length <= maxPoints || maxPoints < 3) return [...data];
  const out: T[] = [data[0]!];
  const bucketSize = (data.length - 2) / (maxPoints - 2);
  let a = 0;

  for (let i = 0; i < maxPoints - 2; i += 1) {
    const avgStart = Math.floor((i + 1) * bucketSize) + 1;
    const avgEnd = Math.min(Math.floor((i + 2) * bucketSize) + 1, data.length);
    let avgX = 0;
    let avgY = 0;
    const avgLen = Math.max(1, avgEnd - avgStart);
    for (let j = avgStart; j < avgEnd; j += 1) {
      avgX += j;
      avgY += Number(data[j]?.[valueKey] ?? 0);
    }
    avgX /= avgLen;
    avgY /= avgLen;

    const rangeStart = Math.floor(i * bucketSize) + 1;
    const rangeEnd = Math.floor((i + 1) * bucketSize) + 1;
    const pointAX = a;
    const pointAY = Number(data[a]?.[valueKey] ?? 0);

    let maxArea = -1;
    let nextA = rangeStart;
    for (let j = rangeStart; j < rangeEnd; j += 1) {
      const y = Number(data[j]?.[valueKey] ?? 0);
      const area = Math.abs((pointAX - avgX) * (y - pointAY) - (pointAX - j) * (avgY - pointAY)) * 0.5;
      if (area > maxArea) {
        maxArea = area;
        nextA = j;
      }
    }
    out.push(data[nextA]!);
    a = nextA;
  }
  out.push(data[data.length - 1]!);
  return out;
}

export function niceMaxValue(rawMax: number): number {
  if (rawMax <= 0) return 10;
  const exp = Math.floor(Math.log10(rawMax));
  const pow = 10 ** exp;
  const frac = rawMax / pow;
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return nice * pow;
}

export function formatCompactNumber(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** Builds a smooth monotone-damped cubic Bézier SVG path through (x,y) points. */
export function buildSmoothCurvePath(pts: readonly { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0]!.x} ${pts[0]!.y}`;
  if (pts.length === 2) return `M ${pts[0]!.x} ${pts[0]!.y} L ${pts[1]!.x} ${pts[1]!.y}`;
  const segs: string[] = [`M ${pts[0]!.x} ${pts[0]!.y}`];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const dx = p2.x - p1.x;
    const cp1x = p1.x + dx / 3;
    const cp2x = p2.x - dx / 3;
    const m1 = (p2.y - p0.y) / 6;
    const m2 = (p3.y - p1.y) / 6;
    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);
    const cp1y = Math.max(minY, Math.min(maxY, p1.y + m1));
    const cp2y = Math.max(minY, Math.min(maxY, p2.y - m2));
    segs.push(`C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x} ${p2.y}`);
  }
  return segs.join(' ');
}

export function computeCartesianChart(
  data: readonly Record<string, unknown>[],
  categoryKey: string,
  seriesInput: readonly ChartSeriesInput[],
  hiddenKeys: readonly string[] = [],
  width = 640,
  height = 280,
): CartesianChartModel {
  const plotLeft = 48;
  const plotRight = width - 16;
  const plotTop = 18;
  const plotBottom = height - 34;
  const plotW = Math.max(10, plotRight - plotLeft);
  const plotH = Math.max(10, plotBottom - plotTop);

  const visibleSeries = seriesInput.filter((s) => !hiddenKeys.includes(s.key));
  const categories = data.map((row) => String(row[categoryKey] ?? ''));
  const n = Math.max(1, data.length);

  let rawMax = 0;
  for (const row of data) {
    for (const s of visibleSeries) {
      const v = Number(row[s.key] ?? 0);
      if (Number.isFinite(v) && v > rawMax) rawMax = v;
    }
  }
  const maxVal = niceMaxValue(rawMax * 1.08);

  const tickCount = 4;
  const ticks: AxisTick[] = Array.from({ length: tickCount + 1 }, (_, i) => {
    const val = (maxVal / tickCount) * i;
    const y = plotBottom - (val / maxVal) * plotH;
    return { value: val, label: formatCompactNumber(val), y: Number(y.toFixed(1)) };
  });

  const stepW = plotW / n;
  const xCenters = data.map((_, i) =>
    n === 1 ? plotLeft + plotW / 2 : Number((plotLeft + stepW * i + stepW / 2).toFixed(1)),
  );

  const sCount = Math.max(1, visibleSeries.length);
  const groupW = Math.min(stepW * 0.72, 64);
  const barW = Math.max(6, (groupW - (sCount - 1) * 4) / sCount);

  const series: CartesianSeriesGeometry[] = visibleSeries.map((s, sIdx) => {
    const origIdx = seriesInput.findIndex((o) => o.key === s.key);
    const color = s.color ?? CHART_SERIES_VARS[origIdx % CHART_SERIES_VARS.length]!;
    const points = data.map((row, idx) => {
      const value = Number(row[s.key] ?? 0);
      const y = Number((plotBottom - (Math.max(0, value) / maxVal) * plotH).toFixed(1));
      return { x: xCenters[idx]!, y, value, category: categories[idx]! };
    });

    const linePath = buildSmoothCurvePath(points);
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1]!.x} ${plotBottom} L ${points[0]!.x} ${plotBottom} Z`
        : '';

    const bars = points.map((pt, idx) => {
      const startX = xCenters[idx]! - groupW / 2 + sIdx * (barW + 4);
      const h = Math.max(1, plotBottom - pt.y);
      return {
        x: Number(startX.toFixed(1)),
        y: pt.y,
        width: Number(barW.toFixed(1)),
        height: Number(h.toFixed(1)),
        value: pt.value,
        category: pt.category,
      };
    });

    return { key: s.key, label: s.label, color, linePath, areaPath, points, bars };
  });

  return { width, height, plotLeft, plotRight, plotTop, plotBottom, categories, xCenters, ticks, series, maxVal };
}

export interface DonutSliceGeometry {
  label: string;
  value: number;
  percent: number;
  color: string;
  path: string;
}

export function computeDonutSlices(
  data: readonly Record<string, unknown>[],
  labelKey: string,
  valueKey: string,
  cx = 110,
  cy = 110,
  outerR = 92,
  innerR = 54,
): { total: number; slices: DonutSliceGeometry[] } {
  const total = data.reduce((sum, row) => sum + Math.max(0, Number(row[valueKey] ?? 0)), 0);
  if (total <= 0) return { total: 0, slices: [] };

  let cursor = -Math.PI / 2;
  const slices: DonutSliceGeometry[] = data.map((row, idx) => {
    const value = Math.max(0, Number(row[valueKey] ?? 0));
    const ratio = value / total;
    const sweep = Math.min(Math.PI * 1.999, ratio * Math.PI * 2);
    const end = cursor + sweep;
    const largeArc = sweep > Math.PI ? 1 : 0;

    const x1 = cx + outerR * Math.cos(cursor);
    const y1 = cy + outerR * Math.sin(cursor);
    const x2 = cx + outerR * Math.cos(end);
    const y2 = cy + outerR * Math.sin(end);
    const x3 = cx + innerR * Math.cos(end);
    const y3 = cy + innerR * Math.sin(end);
    const x4 = cx + innerR * Math.cos(cursor);
    const y4 = cy + innerR * Math.sin(cursor);

    const path = [
      `M ${x1.toFixed(1)} ${y1.toFixed(1)}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      `L ${x3.toFixed(1)} ${y3.toFixed(1)}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4.toFixed(1)} ${y4.toFixed(1)}`,
      'Z',
    ].join(' ');

    cursor = end;
    return {
      label: String(row[labelKey] ?? ''),
      value,
      percent: Number((ratio * 100).toFixed(1)),
      color: CHART_SERIES_VARS[idx % CHART_SERIES_VARS.length]!,
      path,
    };
  });

  return { total, slices };
}

export interface FunnelStageGeometry {
  label: string;
  value: number;
  percentOfFirst: number;
  color: string;
  points: string;
  path: string;
  yCenter: number;
  barWidth: number;
  detached: boolean;
}

export function computeFunnelStages(
  data: readonly Record<string, unknown>[],
  labelKey: string,
  valueKey: string,
  width = 560,
  height = 240,
): FunnelStageGeometry[] {
  if (data.length === 0) return [];
  const maxVal = Math.max(1, ...data.map((r) => Number(r[valueKey] ?? 0)));
  const first = Math.max(1, Number(data[0]?.[valueKey] ?? 1));
  const rowH = height / data.length;
  const maxBarW = Math.max(150, width - 270);
  const centerX = width / 2;

  return data.map((row, idx) => {
    const val = Math.max(0, Number(row[valueKey] ?? 0));
    const prevVal = idx > 0 ? Math.max(0, Number(data[idx - 1]?.[valueKey] ?? val)) : val;
    const nextVal = idx + 1 < data.length ? Math.max(0, Number(data[idx + 1]?.[valueKey] ?? 0)) : val * 0.9;
    const detached = idx > 0 && val > prevVal;
    const topW = Math.max(46, (val / maxVal) * maxBarW);
    // Prevent ugly inverted-bowtie flare when next stage is larger than current stage
    const rawNextW = Math.max(38, (nextVal / maxVal) * maxBarW);
    const botW = nextVal > val ? topW : Math.max(topW * 0.62, Math.min(topW, rawNextW));
    const y0 = idx * rowH + (detached ? 7 : 4);
    const y1 = (idx + 1) * rowH - 4;

    const tlx = centerX - topW / 2;
    const trx = centerX + topW / 2;
    const brx = centerX + botW / 2;
    const blx = centerX - botW / 2;
    const r = Math.min(6, (y1 - y0) / 3);

    const points = [
      `${tlx.toFixed(1)},${y0.toFixed(1)}`,
      `${trx.toFixed(1)},${y0.toFixed(1)}`,
      `${brx.toFixed(1)},${y1.toFixed(1)}`,
      `${blx.toFixed(1)},${y1.toFixed(1)}`,
    ].join(' ');

    const path = [
      `M ${(tlx + r).toFixed(1)} ${y0.toFixed(1)}`,
      `L ${(trx - r).toFixed(1)} ${y0.toFixed(1)}`,
      `Q ${trx.toFixed(1)} ${y0.toFixed(1)} ${(trx - (trx - brx) * 0.12).toFixed(1)} ${(y0 + r).toFixed(1)}`,
      `L ${(brx + (trx - brx) * 0.12).toFixed(1)} ${(y1 - r).toFixed(1)}`,
      `Q ${brx.toFixed(1)} ${y1.toFixed(1)} ${(brx - r).toFixed(1)} ${y1.toFixed(1)}`,
      `L ${(blx + r).toFixed(1)} ${y1.toFixed(1)}`,
      `Q ${blx.toFixed(1)} ${y1.toFixed(1)} ${(blx - (blx - tlx) * 0.12).toFixed(1)} ${(y1 - r).toFixed(1)}`,
      `L ${(tlx + (blx - tlx) * 0.12).toFixed(1)} ${(y0 + r).toFixed(1)}`,
      `Q ${tlx.toFixed(1)} ${y0.toFixed(1)} ${(tlx + r).toFixed(1)} ${y0.toFixed(1)}`,
      'Z',
    ].join(' ');

    return {
      label: String(row[labelKey] ?? ''),
      value: val,
      percentOfFirst: Number(((val / first) * 100).toFixed(1)),
      color: CHART_SERIES_VARS[idx % CHART_SERIES_VARS.length]!,
      points,
      path,
      yCenter: Number(((y0 + y1) / 2).toFixed(1)),
      barWidth: Number(topW.toFixed(1)),
      detached,
    };
  });
}

export interface GaugeTickGeometry {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
  active: boolean;
}

export function computeGaugeGeometry(value: number, min = 0, max = 100): {
  ratio: number;
  arcPath: string;
  trackPath: string;
  outerRingPath: string;
  needleX: number;
  needleY: number;
  ticks: GaugeTickGeometry[];
  minPos: { x: number; y: number };
  maxPos: { x: number; y: number };
} {
  const safeSpan = max > min ? max - min : 100;
  const ratio = Math.max(0, Math.min(1, (value - min) / safeSpan));
  const cx = 110;
  const cy = 104;
  const r = 74;
  const outerR = 86;
  const startDeg = 145;
  const sweepDeg = 250;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const arcFor = (radius: number, degSpan: number) => {
    const clamped = Math.max(0.5, degSpan);
    const a0 = toRad(startDeg);
    const a1 = toRad(startDeg + clamped);
    const x0 = cx + radius * Math.cos(a0);
    const y0 = cy + radius * Math.sin(a0);
    const x1 = cx + radius * Math.cos(a1);
    const y1 = cy + radius * Math.sin(a1);
    const largeArc = clamped > 180 ? 1 : 0;
    return {
      path: `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${radius} ${radius} 0 ${largeArc} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`,
      endX: Number(x1.toFixed(1)),
      endY: Number(y1.toFixed(1)),
    };
  };

  const track = arcFor(r, sweepDeg);
  const outer = arcFor(outerR, sweepDeg);
  const active = arcFor(r, Math.max(0.6, ratio * sweepDeg));

  const tickCount = 20;
  const ticks: GaugeTickGeometry[] = Array.from({ length: tickCount + 1 }, (_, i) => {
    const t = i / tickCount;
    const major = i % 5 === 0;
    const a = toRad(startDeg + t * sweepDeg);
    const rInner = major ? 54 : 58;
    const rOuter = 63;
    return {
      x1: Number((cx + rInner * Math.cos(a)).toFixed(1)),
      y1: Number((cy + rInner * Math.sin(a)).toFixed(1)),
      x2: Number((cx + rOuter * Math.cos(a)).toFixed(1)),
      y2: Number((cy + rOuter * Math.sin(a)).toFixed(1)),
      major,
      active: t <= ratio + 0.001,
    };
  });

  const aMin = toRad(startDeg);
  const aMax = toRad(startDeg + sweepDeg);
  const labelY = Number((cy + r * Math.sin(aMin) + 20).toFixed(1));
  return {
    ratio,
    trackPath: track.path,
    outerRingPath: outer.path,
    arcPath: ratio <= 0 ? '' : active.path,
    needleX: active.endX,
    needleY: active.endY,
    ticks,
    minPos: { x: Number((cx + r * Math.cos(aMin)).toFixed(1)), y: labelY },
    maxPos: { x: Number((cx + r * Math.cos(aMax)).toFixed(1)), y: labelY },
  };
}

export function computeSparklineGeometry(
  values: readonly number[],
  width = 160,
  height = 40,
): { linePath: string; areaPath: string; lastX: number; lastY: number } {
  if (values.length === 0) return { linePath: '', areaPath: '', lastX: 0, lastY: height / 2 };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max > min ? max - min : 1;
  const padX = 5;
  const padY = 5;
  const innerH = Math.max(4, height - padY * 2);
  const stepX = values.length > 1 ? (width - padX * 2) / (values.length - 1) : 0;

  const pts = values.map((v, i) => ({
    x: Number((padX + i * stepX).toFixed(1)),
    y: Number((height - padY - ((v - min) / span) * innerH).toFixed(1)),
  }));
  const linePath = buildSmoothCurvePath(pts);
  const areaPath = `${linePath} L ${pts[pts.length - 1]!.x} ${height} L ${pts[0]!.x} ${height} Z`;
  const last = pts[pts.length - 1]!;
  return { linePath, areaPath, lastX: last.x, lastY: last.y };
}

export interface HeatmapCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function quantizeHeatmapCells(raw: readonly { date: string; count: number }[]): HeatmapCell[] {
  const max = Math.max(1, ...raw.map((r) => r.count));
  return raw.map((r) => {
    const ratio = r.count / max;
    const level: 0 | 1 | 2 | 3 | 4 =
      r.count <= 0 ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
    return { ...r, level };
  });
}
