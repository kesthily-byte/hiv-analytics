'use client';

import React, { useMemo, useState } from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { YearlyCaseStat } from '@/lib/hivSupabase';

type MetricKey = 'cumulative' | 'annualNew';

export default function YearlyTrendChart({
  yearlyData,
}: {
  yearlyData: YearlyCaseStat[];
}) {
  const [activeMetrics, setActiveMetrics] = useState<MetricKey[]>([
    'cumulative',
    'annualNew',
  ]);

  const toggleMetric = (key: MetricKey) => {
    setActiveMetrics((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const chartRows = useMemo(() => {
    const sorted = [...yearlyData].sort((a, b) => Number(a.year) - Number(b.year));
    return sorted.map((row, idx) => {
      const cum = Number(row.cumulative_cases) || 0;
      const prevCum = idx === 0 ? 0 : Number(sorted[idx - 1].cumulative_cases) || 0;
      return {
        year: row.year,
        cumulative_cases: cum,
        new_cases: Math.max(0, cum - prevCum),
      };
    });
  }, [yearlyData]);

  const showCumulative = activeMetrics.includes('cumulative');
  const showAnnualNew = activeMetrics.includes('annualNew');

  return (
    <div className="w-full overflow-hidden bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <TrendingUp className="w-4 h-4 text-emerald-600" /> Year-Wise HIV Cases (1993–Present)
          </span>
          <p className="text-xs text-slate-500 mt-1">
            Toggle between Cumulative Cases and Annual New Cases or view both
          </p>
        </div>

        {/* Comparison Presets + Individual Toggles */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <button
            type="button"
            onClick={() => setActiveMetrics(['cumulative', 'annualNew'])}
            className={
              'px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ' +
              (activeMetrics.length === 2
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100')
            }
          >
            Both
          </button>

          <button
            type="button"
            onClick={() => toggleMetric('cumulative')}
            className={
              'px-3 py-1.5 rounded-lg text-xs font-semibold border transition ' +
              (showCumulative
                ? 'bg-blue-50 text-blue-800 border-blue-300'
                : 'bg-white text-slate-400 border-slate-200')
            }
          >
            ■ Cumulative Cases
          </button>

          <button
            type="button"
            onClick={() => toggleMetric('annualNew')}
            className={
              'px-3 py-1.5 rounded-lg text-xs font-semibold border transition ' +
              (showAnnualNew
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-white text-slate-400 border-slate-200')
            }
          >
            — Annual New Cases
          </button>
        </div>
      </div>

      <div className="h-[240px] sm:h-[300px] lg:h-[350px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartRows}
            margin={{ top: 10, right: 8, left: 0, bottom: 12 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 10, fill: '#475569' }}
              interval="preserveStartEnd"
              angle={-35}
              textAnchor="end"
              height={45}
            />

            {/* Primary axis for both HIV case metrics */}
            <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#475569' }} />

            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                borderColor: '#e2e8f0',
                fontSize: '13px',
              }}
            />
            <Legend
              align="center"
              verticalAlign="bottom"
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
            />

            {showCumulative && (
              <Bar
                yAxisId="left"
                dataKey="cumulative_cases"
                name="Cumulative Cases (Bars)"
                fill="#93c5fd"
                barSize={18}
              />
            )}

            {showAnnualNew && (
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="new_cases"
                name="Annual New Cases"
                stroke="#059669"
                strokeWidth={3}
                dot={{ r: 3.5, fill: '#059669' }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
