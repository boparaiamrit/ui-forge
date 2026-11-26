import * as React from 'react';
import {
  CHART_SERIES_VARS,
  computeCartesianChart,
  computeDonutSlices,
  computeFunnelStages,
  formatCompactNumber,
} from '@ui-forge/contracts';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface ChartSeriesSpec {
  key: string;
  label: string;
  color?: string;
}

export interface ChartCanvasProps {
  chartType: 'line' | 'bar' | 'area' | 'donut' | 'funnel';
  data: readonly Record<string, unknown>[];
  categoryKey: string;
  series: readonly ChartSeriesSpec[];
  heightPx: number;
  dark?: boolean;
}

export function ChartCanvas({
  chartType,
  data,
  categoryKey,
  series,
  heightPx,
}: ChartCanvasProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const [hiddenKeys, setHiddenKeys] = React.useState<string[]>([]);
  const [activeIdx, setActiveIdx] = React.useState<number | null>(null);
  const [asTable, setAsTable] = React.useState(false);

  const primaryKey = series[0] ? series[0].key : 'value';
  const toggleSeries = (key: string) =>
    setHiddenKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const cartesian = React.useMemo(
    () =>
      chartType === 'line' || chartType === 'bar' || chartType === 'area'
        ? computeCartesianChart(data, categoryKey, series, hiddenKeys, 640, Math.max(200, heightPx))
        : null,
    [categoryKey, chartType, data, heightPx, hiddenKeys, series],
  );

  const donut = React.useMemo(
    () => (chartType === 'donut' ? computeDonutSlices(data, categoryKey, primaryKey) : null),
    [categoryKey, chartType, data, primaryKey],
  );

  const funnel = React.useMemo(
    () => (chartType === 'funnel' ? computeFunnelStages(data, categoryKey, primaryKey, 560, Math.max(190, heightPx - 20)) : null),
    [categoryKey, chartType, data, heightPx, primaryKey],
  );

  const onKeyNav = (e: React.KeyboardEvent) => {
    if (data.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIdx((prev) => (prev === null ? 0 : (prev + 1) % data.length));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIdx((prev) => (prev === null ? data.length - 1 : (prev - 1 + data.length) % data.length));
    } else if (e.key === 'Escape') {
      setActiveIdx(null);
    }
  };

  const activeRow = activeIdx !== null && data[activeIdx] ? data[activeIdx] : null;

  return (
    <figure className="space-y-2.5" data-chart-type={chartType}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {cartesian
            ? series.map((s, idx) => {
                const hidden = hiddenKeys.includes(s.key);
                const swatch = s.color ? s.color : CHART_SERIES_VARS[idx % CHART_SERIES_VARS.length]!;
                return (
                  <button
                    key={s.key}
                    type="button"
                    aria-pressed={!hidden}
                    onClick={() => toggleSeries(s.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium transition-opacity cursor-pointer ${hidden ? 'opacity-40 line-through' : 'bg-surface text-foreground'}`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: swatch }} />
                    {s.label}
                  </button>
                );
              })
            : null}
        </div>
        <Button
          size="sm"
          hierarchy="tertiary"
          ariaLabel={asTable ? 'Show chart view' : 'Show data table'}
          onClick={() => setAsTable((v) => !v)}
          className="h-7 px-2 text-[11px]"
        >
          <Icon name={asTable ? 'bar-chart' : 'table'} size={13} />
          {asTable ? 'Chart' : 'Data Table'}
        </Button>
      </div>

      {asTable ? (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-surface-muted/60 text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-start font-medium">{categoryKey}</th>
                {series.map((s) => (
                  <th key={s.key} className="px-3 py-2 text-end font-medium">{s.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-1.5 font-medium text-foreground">{String(row[categoryKey] ?? '')}</td>
                  {series.map((s) => (
                    <td key={s.key} className="px-3 py-1.5 text-end tabular-nums text-muted-foreground">
                      {Number(row[s.key] ?? 0).toLocaleString()}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : cartesian ? (
        <div className="relative" style={{ minHeight: `${heightPx}px` }}>
          <svg
            data-chart-svg="true"
            role="img"
            aria-label={`${chartType} chart`}
            tabIndex={0}
            onKeyDown={onKeyNav}
            onMouseLeave={() => setActiveIdx(null)}
            viewBox={`0 0 ${cartesian.width} ${cartesian.height}`}
            className="w-full overflow-visible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            style={{ height: `${heightPx}px` }}
          >
            <defs>
              {cartesian.series.map((s) => (
                <linearGradient key={s.key} id={`ch-${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={chartType === 'bar' ? 0.96 : chartType === 'area' ? 0.3 : 0.14} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={chartType === 'bar' ? 0.72 : 0.01} />
                </linearGradient>
              ))}
            </defs>
            {cartesian.ticks.map((tick) => (
              <g key={tick.value}>
                <line x1={cartesian.plotLeft} x2={cartesian.plotRight} y1={tick.y} y2={tick.y} stroke="currentColor" strokeOpacity={0.12} strokeDasharray="3 3" />
                <text x={cartesian.plotLeft - 8} y={tick.y + 4} textAnchor="end" fontSize={10} fill="currentColor" opacity={0.62}>
                  {tick.label}
                </text>
              </g>
            ))}

            {activeIdx !== null && cartesian.xCenters[activeIdx] !== undefined ? (
              <line x1={cartesian.xCenters[activeIdx]} x2={cartesian.xCenters[activeIdx]} y1={cartesian.plotTop} y2={cartesian.plotBottom} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 2" />
            ) : null}

            {cartesian.series.map((s) => (
              <g key={s.key}>
                {chartType === 'bar'
                  ? s.bars.map((bar, bIdx) => (
                      <rect
                        key={bIdx}
                        x={bar.x} y={bar.y} width={bar.width} height={bar.height} rx={4}
                        fill={`url(#ch-${uid}-${s.key})`} fillOpacity={activeIdx === null || activeIdx === bIdx ? 1 : 0.45}
                        onMouseEnter={() => setActiveIdx(bIdx)}
                      />
                    ))
                  : (
                    <>
                      <path d={s.areaPath} fill={`url(#ch-${uid}-${s.key})`} />
                      <path d={s.linePath} fill="none" stroke={s.color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                      {s.points.map((pt, pIdx) => (
                        <circle
                          key={pIdx}
                          cx={pt.x} cy={pt.y} r={activeIdx === pIdx ? 5.5 : 3.2}
                          fill="var(--hf-surface, #fff)" stroke={s.color} strokeWidth={activeIdx === pIdx ? 2.5 : 2}
                          onMouseEnter={() => setActiveIdx(pIdx)}
                        />
                      ))}
                    </>
                  )}
              </g>
            ))}

            {cartesian.categories.map((cat, idx) => (
              <text
                key={`${cat}-${idx}`}
                x={cartesian.xCenters[idx]} y={cartesian.plotBottom + 18} textAnchor="middle"
                fontSize={10} fill="currentColor" opacity={activeIdx === idx ? 1 : 0.65} fontWeight={activeIdx === idx ? 600 : 400}
                onMouseEnter={() => setActiveIdx(idx)}
              >
                {cat}
              </text>
            ))}
          </svg>
        </div>
      ) : donut ? (
        <div className="flex flex-wrap items-center justify-center gap-6 py-2">
          <svg
            data-chart-svg="true"
            role="img"
            aria-label="donut chart"
            viewBox="0 0 220 220"
            className="h-52 w-52 shrink-0"
          >
            {donut.slices.map((sl, idx) => (
              <path
                key={sl.label}
                d={sl.path}
                fill={sl.color}
                opacity={activeIdx === null || activeIdx === idx ? 1 : 0.45}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
              />
            ))}
            <text x={110} y={106} textAnchor="middle" fontSize={18} fontWeight={700} fill="currentColor">
              {formatCompactNumber(donut.total)}
            </text>
            <text x={110} y={124} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.62}>
              Total
            </text>
          </svg>
          <ul className="space-y-1.5 text-xs">
            {donut.slices.map((sl, idx) => (
              <li
                key={sl.label}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className="flex items-center gap-2"
              >
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: sl.color }} />
                <span className="font-medium text-foreground">{sl.label}</span>
                <span className="tabular-nums text-muted-foreground">
                  {sl.value.toLocaleString()} ({sl.percent}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : funnel ? (
        <svg
          data-chart-svg="true"
          role="img"
          aria-label="funnel chart"
          viewBox={`0 0 560 ${Math.max(190, heightPx - 20)}`}
          className="w-full"
          style={{ height: `${heightPx}px` }}
        >
          {funnel.map((stage, idx) => (
            <g
              key={stage.label}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
            >
              {stage.detached ? (
                <line x1={120} x2={440} y1={stage.yCenter - 22} y2={stage.yCenter - 22} stroke="currentColor" strokeOpacity={0.16} strokeDasharray="4 4" />
              ) : null}
              <path
                d={stage.path}
                fill={stage.color}
                fillOpacity={activeIdx === null || activeIdx === idx ? 0.92 : 0.45}
              />
              <text x={8} y={stage.yCenter + 4} textAnchor="start" fontSize={11} fontWeight={600} fill="currentColor">
                {stage.label}
              </text>
              <text x={552} y={stage.yCenter + 4} textAnchor="end" fontSize={11} fontWeight={600} fill="currentColor" opacity={0.85}>
                {stage.value.toLocaleString()} ({stage.percentOfFirst}%)
              </text>
            </g>
          ))}
        </svg>
      ) : null}

      {activeRow && !asTable ? (
        <figcaption className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-surface-muted/50 px-3 py-1.5 text-xs">
          <span className="font-semibold text-foreground">{String(activeRow[categoryKey] ?? '')}</span>
          {series.map((s) => (
            <span key={s.key} className="tabular-nums text-muted-foreground">
              {s.label}: <strong className="text-foreground">{Number(activeRow[s.key] ?? 0).toLocaleString()}</strong>
            </span>
          ))}
        </figcaption>
      ) : null}
    </figure>
  );
}
