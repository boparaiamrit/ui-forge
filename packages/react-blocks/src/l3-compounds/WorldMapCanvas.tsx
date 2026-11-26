import * as React from 'react';
import {
  WORLD_GLOBE_OUTLINE,
  WORLD_GRATICULES,
  type QuantizedGeoRegion,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Flag } from '../l1-atoms/Flag';
import { Icon } from '../l1-atoms/Icon';

export interface WorldMapCanvasProps {
  regions: readonly QuantizedGeoRegion[];
  metricLabel: string;
  selectedCode?: string | null;
  onSelectRegion?: (code: string) => void;
}

const HEAT_OPACITY = [0.22, 0.42, 0.62, 0.82, 0.98] as const;

export function WorldMapCanvas({
  regions,
  metricLabel,
  selectedCode = null,
  onSelectRegion,
}: WorldMapCanvasProps) {
  const [hoveredCode, setHoveredCode] = React.useState<string | null>(null);
  const [asTable, setAsTable] = React.useState(false);

  const activeCode = hoveredCode ?? selectedCode ?? 'AE';
  const active = regions.find((r) => r.code === activeCode) ?? regions[0] ?? null;

  // Render inactive countries first, then active monitored countries on top for crisp selection/hit targets
  const ordered = React.useMemo(() => {
    const inactive = regions.filter((r) => r.value <= 0);
    const hot = regions.filter((r) => r.value > 0);
    return [...inactive, ...hot];
  }, [regions]);

  const tooltipX = active ? (active.cx > 760 ? active.cx - 178 : active.cx + 14) : 0;
  const tooltipY = active ? Math.max(16, Math.min(430, active.cy - 28)) : 0;

  return (
    <div data-slot="world-map" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span>Low</span>
          <div className="flex items-center gap-1">
            {HEAT_OPACITY.map((op, idx) => (
              <span
                key={idx}
                className="h-2.5 w-5 rounded-xs"
                style={{ backgroundColor: 'var(--hf-primary, #1d4ed8)', opacity: op }}
              />
            ))}
          </div>
          <span>High ({metricLabel}) · Natural Earth 110m</span>
        </div>
        <Button size="sm" hierarchy="tertiary" onClick={() => setAsTable((v) => !v)} className="h-7 px-2 text-[11px]">
          <Icon name={asTable ? 'map' : 'table'} size={13} />
          {asTable ? 'Map View' : 'Data Table'}
        </Button>
      </div>

      {asTable ? (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-surface-muted/70 text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-start font-medium">Region</th>
                <th className="px-3 py-2 text-end font-medium">{metricLabel}</th>
                <th className="px-3 py-2 text-start font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {regions.filter((r) => r.value > 0).map((r) => (
                <tr key={r.code}>
                  <td className="px-3 py-1.5 flex items-center gap-2">
                    <Flag code={r.code} size="xs" decorative />
                    <span className="font-medium text-foreground">{r.name}</span>
                  </td>
                  <td className="px-3 py-1.5 text-end font-semibold tabular-nums">{r.value}</td>
                  <td className="px-3 py-1.5 text-muted-foreground">{r.secondaryLabel ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface-muted/20 p-2">
          <svg
            data-world-map-svg="true"
            viewBox="0 16 1000 456"
            className="w-full h-[360px]"
            role="img"
            aria-label={`Global choropleth map: ${metricLabel}`}
          >
            <path
              d={WORLD_GLOBE_OUTLINE}
              fill="var(--hf-primary, #1d4ed8)"
              fillOpacity={0.035}
              stroke="var(--hf-border, #cbd5e1)"
              strokeWidth={1}
            />
            {WORLD_GRATICULES.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.07}
                strokeWidth={0.7}
                strokeDasharray="2.5 3.5"
              />
            ))}

            {ordered.map((r) => {
              const isSelected = active?.code === r.code;
              const isHot = r.value > 0;
              return (
                <g
                  key={r.code}
                  data-geo-region={r.code}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredCode(r.code)}
                  onMouseLeave={() => setHoveredCode(null)}
                  onClick={() => onSelectRegion?.(r.code)}
                >
                  <path
                    d={r.path}
                    fill={isHot ? 'var(--hf-primary, #1d4ed8)' : 'currentColor'}
                    fillOpacity={isHot ? HEAT_OPACITY[r.level] : isSelected ? 0.24 : 0.13}
                    stroke={isSelected ? 'var(--hf-fg, #0f172a)' : 'var(--hf-surface, #ffffff)'}
                    strokeWidth={isSelected ? 1.5 : 0.6}
                    strokeLinejoin="round"
                  />
                  {isHot ? (
                    <>
                      <circle cx={r.cx} cy={r.cy} r={10} fill="transparent" />
                      {isSelected ? (
                        <circle cx={r.cx} cy={r.cy} r={10.5} fill="var(--hf-primary, #1d4ed8)" fillOpacity={0.22} />
                      ) : null}
                      <circle
                        cx={r.cx}
                        cy={r.cy}
                        r={isSelected ? 4.4 : 2.8}
                        fill="#ffffff"
                        stroke="var(--hf-primary, #1d4ed8)"
                        strokeWidth={1.6}
                      />
                    </>
                  ) : null}
                </g>
              );
            })}

            {active ? (
              <g className="pointer-events-none" transform={`translate(${tooltipX}, ${tooltipY})`}>
                <rect
                  width={166}
                  height={36}
                  rx={8}
                  fill="var(--hf-surface, #ffffff)"
                  stroke="var(--hf-border, #cbd5e1)"
                  strokeWidth={1}
                />
                <text x={10} y={15} fontSize={10.5} fontWeight={700} fill="var(--hf-fg, #0f172a)">
                  {active.name.slice(0, 21)}
                </text>
                <text x={10} y={28} fontSize={9.5} fill="var(--hf-muted-fg, #475569)">
                  {active.value > 0 ? `${metricLabel}: ${active.value}` : 'No active simulation'}
                </text>
              </g>
            ) : null}
          </svg>
        </div>
      )}

      {active ? (
        <div
          data-geo-callout="true"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted/40 px-3 py-2 text-xs"
        >
          <div className="flex items-center gap-2">
            <Flag code={active.code} size="sm" />
            <strong className="text-foreground">{active.name}</strong>
            <span className="text-muted-foreground">{active.secondaryLabel ?? 'Monitored region'}</span>
          </div>
          <Badge tone={active.value >= 75 ? 'warn' : 'primary'}>
            {metricLabel}: {active.value}
          </Badge>
        </div>
      ) : null}
    </div>
  );
}
