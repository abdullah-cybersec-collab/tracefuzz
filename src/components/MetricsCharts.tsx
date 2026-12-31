import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ThemePresetId } from '../i18n.ts';
import type { TelemetryPoint } from '../types.ts';
import { formatCompact, formatNumber } from '../utils/formatters.ts';

interface MetricsChartsProps {
  points: TelemetryPoint[];
  selectedTargetLabel: string;
  isDark: boolean;
  themeId: ThemePresetId;
}

type TimeWindow = '20' | '60' | 'all';

const CHART_PALETTE: Record<
  ThemePresetId,
  { strokeDark: string; strokeLight: string; secondaryDark: string; secondaryLight: string }
> = {
  crimson: {
    strokeDark: '#f87171',
    strokeLight: '#b91c1c',
    secondaryDark: '#fbbf24',
    secondaryLight: '#b45309',
  },
  cobalt: {
    strokeDark: '#60a5fa',
    strokeLight: '#2563eb',
    secondaryDark: '#2dd4bf',
    secondaryLight: '#0d9488',
  },
  emerald: {
    strokeDark: '#34d399',
    strokeLight: '#059669',
    secondaryDark: '#fbbf24',
    secondaryLight: '#b45309',
  },
  amber: {
    strokeDark: '#fbbf24',
    strokeLight: '#d97706',
    secondaryDark: '#f87171',
    secondaryLight: '#dc2626',
  },
  violet: {
    strokeDark: '#a78bfa',
    strokeLight: '#7c3aed',
    secondaryDark: '#22d3ee',
    secondaryLight: '#0891b2',
  },
  cyan: {
    strokeDark: '#22d3ee',
    strokeLight: '#0891b2',
    secondaryDark: '#34d399',
    secondaryLight: '#059669',
  },
};

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-md border border-slate-200 dark:border-red-900/60 bg-white dark:bg-[#16080a]/95 backdrop-blur-md px-3 py-2 shadow-xl text-xs animate-fade-up">
      <div className="font-mono text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
        {label}
      </div>
      <div className="space-y-1">
        {payload.map((entry) => {
          const isCov = entry.dataKey === 'coveragePct';
          const isExec = entry.dataKey === 'execPerSec';
          const display = isCov
            ? `${Number(entry.value ?? 0).toFixed(2)}%`
            : isExec
              ? `${formatNumber(Number(entry.value ?? 0))} exec/s`
              : formatNumber(Number(entry.value ?? 0));
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span
                  className="inline-block w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                {display}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MetricsCharts({
  points,
  selectedTargetLabel,
  isDark,
  themeId,
}: MetricsChartsProps) {
  const [windowSize, setWindowSize] = useState<TimeWindow>('60');

  const slicedPoints = useMemo(() => {
    if (windowSize === 'all') return points;
    const count = Number(windowSize);
    return points.slice(-count);
  }, [points, windowSize]);

  const palette = CHART_PALETTE[themeId] ?? CHART_PALETTE.crimson;
  const primaryStroke = isDark ? palette.strokeDark : palette.strokeLight;
  const secondaryStroke = isDark ? palette.secondaryDark : palette.secondaryLight;
  const gridStroke = isDark
    ? themeId === 'crimson'
      ? 'rgba(153, 27, 27, 0.22)'
      : 'rgba(148, 163, 184, 0.14)'
    : '#e2e8f0';
  const axisTickColor = isDark ? '#b6a4a7' : '#64748b';
  const latest = slicedPoints[slicedPoints.length - 1];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Execution Speed & Coverage Progression */}
      <section className="xl:col-span-7 border border-slate-200 bg-white theme-surface fx-edge-trace rounded-lg p-5 flex flex-col transition-shadow duration-300 hover:shadow-[0_12px_36px_-18px_rgba(var(--accent-rgb),0.45)]">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Throughput &amp; Coverage Progression
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {selectedTargetLabel} · Execution rate (exec/s) vs. branch coverage (%)
            </p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-black/40 border border-transparent dark:border-red-950/40 rounded-md">
            {(
              [
                { id: '20', label: 'Recent' },
                { id: '60', label: '60 ticks' },
                { id: 'all', label: 'All' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setWindowSize(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                  windowSize === opt.id
                    ? 'bg-white dark:bg-accent-soft text-slate-900 dark:text-accent shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 mb-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-0.5"
              style={{ backgroundColor: primaryStroke }}
            />
            <span>Execution speed</span>
            {latest && (
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                {formatNumber(latest.execPerSec)}/s
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-0.5"
              style={{ backgroundColor: secondaryStroke }}
            />
            <span>Coverage</span>
            {latest && (
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                {latest.coveragePct.toFixed(2)}%
              </span>
            )}
          </div>
        </div>

        <div className="h-[260px] w-full min-w-0">
          {slicedPoints.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 animate-pulse-soft">
              Waiting for telemetry samples over WebSocket…
            </div>
          ) : (
            <ResponsiveContainer key={windowSize} width="100%" height="100%">
              <ComposedChart
                data={slicedPoints}
                margin={{ top: 8, right: 8, left: -6, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="execFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={primaryStroke} stopOpacity={isDark ? 0.34 : 0.18} />
                    <stop offset="95%" stopColor={primaryStroke} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: gridStroke }}
                  minTickGap={34}
                />
                <YAxis
                  yAxisId="exec"
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompact(Number(v))}
                  width={52}
                />
                <YAxis
                  yAxisId="cov"
                  orientation="right"
                  domain={['auto', 'auto']}
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${Number(v).toFixed(0)}%`}
                  width={44}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  yAxisId="exec"
                  type="monotone"
                  dataKey="execPerSec"
                  name="Execution speed"
                  stroke={primaryStroke}
                  strokeWidth={2}
                  fill="url(#execFill)"
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="cov"
                  type="monotone"
                  dataKey="coveragePct"
                  name="Coverage"
                  stroke={secondaryStroke}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0, fill: secondaryStroke }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Unique Crashes Over Time */}
      <section className="xl:col-span-5 border border-slate-200 bg-white theme-surface fx-edge-trace rounded-lg p-5 flex flex-col transition-shadow duration-300 hover:shadow-[0_12px_36px_-18px_rgba(var(--accent-rgb),0.45)]">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Unique Crashes Over Time
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Deduplicated cumulative signatures across active window
            </p>
          </div>
          {latest && (
            <div className="text-right shrink-0">
              <div className="font-mono text-lg font-semibold text-accent tabular-nums leading-none">
                {formatNumber(latest.uniqueCrashes)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                total unique
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 mb-3 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-block w-2.5 h-0.5 bg-red-600 dark:bg-red-400" />
          <span>Cumulative unique crash signatures</span>
        </div>

        <div className="h-[260px] w-full min-w-0">
          {slicedPoints.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 animate-pulse-soft">
              Waiting for crash trend series…
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={slicedPoints}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="crashFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={isDark ? 0.36 : 0.18} />
                    <stop offset="95%" stopColor="#7f1d1d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: gridStroke }}
                  minTickGap={34}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="stepAfter"
                  dataKey="uniqueCrashes"
                  name="Unique crashes"
                  stroke={isDark ? '#f87171' : '#b91c1c'}
                  strokeWidth={2}
                  fill="url(#crashFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
    </div>
  );
}
