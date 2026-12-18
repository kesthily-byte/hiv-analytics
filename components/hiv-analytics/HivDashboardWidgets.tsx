'use client';

import React from 'react';
import { Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import {
  AnimatedCounter,
  AnimatedProgressBar,
  RevealCard,
} from './MotionPrimitives';

export function SidebarMetricCard({
  title,
  total,
  pct,
  color,
  badgeBg,
  icon,
}: {
  title: string;
  total: number;
  pct: number;
  color: string;
  badgeBg: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 sm:p-5 transition-all duration-200 hover:bg-white hover:shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${badgeBg}`}>
            {icon}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">{title}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Total: <AnimatedCounter value={total} />
            </p>
          </div>
        </div>
        <span className="text-sm font-bold" style={{ color }}>
          <AnimatedCounter value={pct} decimals={1} suffix="%" />
        </span>
      </div>
      <div className="mt-3">
        <AnimatedProgressBar
          percentage={pct > 0 ? Math.max(4, pct) : 0}
          color={color}
          heightClass="h-2"
        />
      </div>
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <RevealCard className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 sm:p-5 lg:p-6">
      <p className="text-sm font-semibold text-slate-500">{title}</p>
      <h3 className="text-base font-bold text-slate-900 text-center mt-1 mb-4">{subtitle}</h3>
      {children}
    </RevealCard>
  );
}

export function TintedSummaryBox({
  label,
  value,
  bg,
  text,
}: {
  label: string;
  value: string;
  bg: string;
  text: string;
}) {
  const numericVal = Number(value.replace(/,/g, ''));
  const isNumeric = !isNaN(numericVal) && value.trim() !== '';

  return (
    <div className={`${bg} rounded-xl p-3.5 sm:p-5 transition-transform duration-200 hover:-translate-y-0.5`}>
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className={`text-xl sm:text-2xl lg:text-3xl font-bold mt-1.5 break-words ${text}`}>
        {isNumeric ? <AnimatedCounter value={numericVal} /> : value}
      </p>
    </div>
  );
}

export function DonutCard({
  question,
  subtitle,
  yesLabel,
  noLabel,
  yesVal,
  noVal,
}: {
  question: string;
  subtitle: string;
  yesLabel: string;
  noLabel: string;
  yesVal: number;
  noVal: number;
}) {
  const data = [
    { name: yesLabel, value: yesVal || 0 },
    { name: noLabel, value: noVal || 0 },
  ];
  const hasData = yesVal > 0 || noVal > 0;

  return (
    <RevealCard className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 sm:p-5 flex flex-col items-center text-center">
      <p className="text-sm font-semibold text-slate-700">{question}</p>
      <p className="text-xs font-bold text-slate-500 mt-1 mb-2">{subtitle}</p>
      <div className="h-44 w-full">
        {!hasData ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            No data
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={42}
                outerRadius={66}
                startAngle={90}
                endAngle={-270}
                strokeWidth={2}
                isAnimationActive={true}
                animationDuration={800}
              >
                <Cell fill="#2563eb" />
                <Cell fill="#dc2626" />
              </Pie>
              <Tooltip formatter={(v: any) => Number(v).toLocaleString()} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="flex items-center justify-center gap-4 text-xs text-slate-600 mt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2 rounded-xs bg-[#2563eb]" /> {yesLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2 rounded-xs bg-[#dc2626]" /> {noLabel}
        </span>
      </div>
    </RevealCard>
  );
}

export function EmptyState({ period }: { period: string }) {
  return (
    <div className="h-64 flex items-center justify-center text-sm text-slate-400">
      No records available for this category in {period}.
    </div>
  );
}
