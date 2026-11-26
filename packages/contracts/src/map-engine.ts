/**
 * L0 — Zero-Dependency Natural Earth 110m Choropleth World Geo Map Engine
 *
 * Replaces `react-simple-maps` (6 files in UI Forge apps/web) with 175 real Natural Earth
 * I-projected SVG country paths (Public Domain / CC0), centroids, and 5-tier quantization.
 */

import {
  WORLD_GEO_REGIONS,
  WORLD_GLOBE_OUTLINE,
  WORLD_GRATICULES,
  type GeoRegionShape,
} from './world-atlas-data';

export { WORLD_GEO_REGIONS, WORLD_GLOBE_OUTLINE, WORLD_GRATICULES, type GeoRegionShape };

export interface GeoMetricPoint {
  code: string;
  value: number;
  secondaryLabel?: string;
}

export interface QuantizedGeoRegion extends GeoRegionShape {
  value: number;
  level: 0 | 1 | 2 | 3 | 4;
  secondaryLabel?: string;
}

export function quantizeGeoRegions(metrics: readonly GeoMetricPoint[]): QuantizedGeoRegion[] {
  const byCode = new Map(metrics.map((m) => [m.code.toUpperCase(), m]));
  const maxVal = Math.max(1, ...metrics.map((m) => m.value));

  return WORLD_GEO_REGIONS.map((region) => {
    const hit = byCode.get(region.code);
    const value = hit ? hit.value : 0;
    const ratio = value / maxVal;
    const level: 0 | 1 | 2 | 3 | 4 =
      value <= 0 ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
    return {
      ...region,
      value,
      level,
      secondaryLabel: hit?.secondaryLabel,
    };
  });
}
