'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Activity,
  Users,
  HeartPulse,
  UserMinus,
  ShieldCheck,
  Filter,
  RotateCcw,
  LayoutDashboard,
  BarChart3,
} from 'lucide-react';
import { HivStatRow, DzongkhagStat, YearlyCaseStat } from '@/lib/hivSupabase';
import {
  SidebarMetricCard,
  ChartCard,
  TintedSummaryBox,
  DonutCard,
  EmptyState,
} from './HivDashboardWidgets';
import { motion } from 'framer-motion';
import { RevealCard, TabContentTransition } from './MotionPrimitives';

const BhutanDzongkhagMap = dynamic(
  () => import('./BhutanDzongkhagMap'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-5 lg:p-6">
        <div className="mb-4 h-5 w-56 animate-pulse rounded bg-slate-200" />
        <div className="h-10 w-72 animate-pulse rounded bg-slate-100" />
        <div className="mt-4 h-[240px] sm:h-[300px] lg:h-[350px] animate-pulse rounded-xl bg-slate-100" />
      </div>
    ),
  }
);

const YearlyTrendChart = dynamic(
  () => import('./YearlyTrendChart'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-5 lg:p-6">
        <div className="mb-4 h-5 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-9 w-full animate-pulse rounded bg-slate-100" />
        <div className="mt-4 h-[240px] sm:h-[300px] lg:h-[350px] animate-pulse rounded-xl bg-slate-100" />
      </div>
    ),
  }
);

const PALETTE = [
  '#2563eb',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#db2777',
  '#4f46e5',
];

const CATEGORY_LABELS: Record<string, string> = {
  age_group: 'Age Group Distribution',
  distribution_by_sex: 'Distribution by Sex',
  mode_of_transmission: 'Mode of Transmission',
  modes_of_diagnosis: 'Modes of Diagnosis',
  occupational_background: 'Occupational Background',
};

export default function HivAnalyticsDashboard({
  initialData,
  dzongkhagData,
  yearlyData,
}: {
  initialData: HivStatRow[];
  dzongkhagData: DzongkhagStat[];
  yearlyData: YearlyCaseStat[];
}) {
  const periods = useMemo(() => {
    const unique = Array.from(new Set(initialData.map((d) => d.reporting_period)));
    return unique.sort((a, b) => {
      const yrA = Number(a.match(/\d{4}/)?.[0] || 0);
      const yrB = Number(b.match(/\d{4}/)?.[0] || 0);
      return yrB - yrA;
    });
  }, [initialData]);

  const allCategories = useMemo(
    () =>
      Array.from(new Set(initialData.map((d) => d.category))).filter(
        (c) => c in CATEGORY_LABELS
      ),
    [initialData]
  );

  const [activeView, setActiveView] = useState<'overview' | 'breakdowns'>('overview');
  const [selectedPeriod, setSelectedPeriod] = useState<string>(periods[0] || '');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(allCategories);
  const [minCases, setMinCases] = useState<number>(0);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const resetFilters = () => {
    setSelectedPeriod(periods[0] || '');
    setSelectedCategories(allCategories);
    setMinCases(0);
  };

  const periodRows = useMemo(
    () =>
      initialData.filter(
        (row) => row.reporting_period === selectedPeriod && Number(row.value) >= minCases
      ),
    [initialData, selectedPeriod, minCases]
  );

  const getVal = (code: string) => {
    const matches = initialData.filter(
      (r) => r.reporting_period === selectedPeriod && r.indicator_code === code
    );
    if (!matches.length) return 0;
    return Number(matches[matches.length - 1].value);
  };
  const cumulativeCases = getVal('CUMULATIVE_CASES');
  const plhivInCountry = getVal('PLHIV_IN_COUNTRY');
  const plhivOnArt = getVal('PLHIV_ON_ART') || getVal('LIVING_ON_ART');
  const plhivWithoutArt =
    getVal('PLHIV_WITHOUT_ART') || Math.max(0, plhivInCountry - plhivOnArt);
  const totalDeaths = getVal('TOTAL_DEATHS');
  const attritionTotal = getVal('PLHIV_ATTRITION_TOTAL');

  const newCases = useMemo(() => {
    const manualNew = getVal('NEW_CASES');
    if (manualNew > 0) return manualNew;
    if (!selectedPeriod || cumulativeCases <= 0) return 0;

    const yearMatch = selectedPeriod.match(/\d{4}/);
    if (!yearMatch) return 0;

    const prevYear = Number(yearMatch[0]) - 1;
    const lower = selectedPeriod.toLowerCase();
    const isMidYear = lower.includes('jun') || lower.includes('jul');
    const isYearEnd = lower.includes('dec');

    const prevMatch = initialData.find((r) => {
      if (r.indicator_code !== 'CUMULATIVE_CASES') return false;
      const rp = (r.reporting_period || '').toLowerCase();
      if (!rp.includes(String(prevYear))) return false;
      if (isMidYear) return rp.includes('jun') || rp.includes('jul');
      if (isYearEnd) return rp.includes('dec');
      return false;
    });

    let prevCumulative = prevMatch ? Number(prevMatch.value) : 0;

    if (prevCumulative <= 0 && isYearEnd && Array.isArray(yearlyData)) {
      const yearlyMatch = yearlyData.find((y) => Number(y.year) === prevYear);
      prevCumulative = yearlyMatch ? Number(yearlyMatch.cumulative_cases || 0) : 0;
    }

    return prevCumulative > 0 ? Math.max(0, cumulativeCases - prevCumulative) : 0;
  }, [initialData, yearlyData, selectedPeriod, cumulativeCases]);

  const artCoveragePct =
    plhivInCountry > 0 ? Number(((plhivOnArt / plhivInCountry) * 100).toFixed(1)) : 0;
  const activeSharePct =
    cumulativeCases > 0 ? Number(((plhivInCountry / cumulativeCases) * 100).toFixed(1)) : 0;
  const deathRatePct =
    cumulativeCases > 0 ? Number(((totalDeaths / cumulativeCases) * 100).toFixed(1)) : 0;
  const newSharePct =
    cumulativeCases > 0 ? Number(((newCases / cumulativeCases) * 100).toFixed(1)) : 0;

  const getCategoryData = (cat: string) =>
    periodRows
      .filter((r) => r.category === cat)
      .map((r) => ({
        name: r.indicator_name,
        value: Number(r.value),
        percentage: r.percentage,
      }))
      .sort((a, b) => b.value - a.value);

  const ageData = useMemo(() => getCategoryData('age_group'), [periodRows]);
  const sexData = useMemo(() => getCategoryData('distribution_by_sex'), [periodRows]);
  const transmissionData = useMemo(() => getCategoryData('mode_of_transmission'), [periodRows]);
  const diagnosisData = useMemo(() => getCategoryData('modes_of_diagnosis'), [periodRows]);
  const occupationData = useMemo(() => getCategoryData('occupational_background'), [periodRows]);
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#f8fafc] text-slate-800 pb-16">
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-3.5 py-1.5 rounded-full">
              National HIV/AIDS Surveillance • Bhutan
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              Bhutan HIV/AIDS Epidemiological Analytics
            </h1>
          </div>
          <div className="w-full sm:w-auto text-sm text-slate-600 bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-2xs">
            Active Reporting Period:{' '}
            <span className="font-bold text-slate-900">{selectedPeriod}</span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-7 items-start">
          <aside className="w-full lg:w-[360px] shrink-0 space-y-5 lg:sticky lg:top-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-2 grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
                  { id: 'breakdowns', label: 'Breakdowns', Icon: BarChart3 },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={
                    'relative z-10 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-bold transition-colors cursor-pointer ' +
                    (activeView === id ? 'text-white' : 'text-slate-600 hover:text-slate-900')
                  }
                >
                  {activeView === id && (
                    <motion.span
                      layoutId="activeSidebarViewPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 bg-blue-600 rounded-xl -z-10 shadow-xs"
                    />
                  )}
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Apply Filters</h2>
                </div>
                <button
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Reporting Period / Year
                </label>
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  {periods.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {activeView === 'breakdowns' && (
                <>
                  <div>
                    <p className="text-sm font-bold text-slate-700 mb-2">Analytics Sections</p>
                    <div className="space-y-2.5">
                      {allCategories.map((cat) => (
                        <label
                          key={cat}
                          className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer hover:text-slate-900"
                        >
                          <input
                            type="checkbox"
                            checked={selectedCategories.includes(cat)}
                            onChange={() => toggleCategory(cat)}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span>{CATEGORY_LABELS[cat]}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex justify-between text-sm font-bold text-slate-700 mb-1.5">
                      <span>Min Case Threshold</span>
                      <span className="text-blue-600">{minCases}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={minCases}
                      onChange={(e) => setMinCases(Number(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Key Indicators ({selectedPeriod})
              </p>
              <SidebarMetricCard
                title="Cumulative Cases"
                total={cumulativeCases}
                pct={100}
                color="#ec4899"
                badgeBg="bg-pink-50 text-pink-600"
                icon={<Activity className="w-5 h-5" />}
              />
              <SidebarMetricCard
                title="PLHIV in Country"
                total={plhivInCountry}
                pct={activeSharePct}
                color="#2563eb"
                badgeBg="bg-blue-50 text-blue-600"
                icon={<Users className="w-5 h-5" />}
              />
              <SidebarMetricCard
                title="Living on ART"
                total={plhivOnArt}
                pct={artCoveragePct}
                color="#059669"
                badgeBg="bg-emerald-50 text-emerald-600"
                icon={<HeartPulse className="w-5 h-5" />}
              />
              <SidebarMetricCard
                title="New Cases Detected"
                total={newCases}
                pct={newSharePct}
                color="#7c3aed"
                badgeBg="bg-purple-50 text-purple-600"
                icon={<ShieldCheck className="w-5 h-5" />}
              />
              <SidebarMetricCard
                title="Total Deaths"
                total={totalDeaths}
                pct={deathRatePct}
                color="#eab308"
                badgeBg="bg-amber-50 text-amber-600"
                icon={<UserMinus className="w-5 h-5" />}
              />
            </div>
          </aside>

          <main className="flex-1 min-w-0 space-y-6">
            <TabContentTransition activeKey={`${activeView}-${selectedPeriod}`}>
              {activeView === 'overview' && (
                <section className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">
                      National Overview at a Glance
                    </h2>
                    <button
                      onClick={() => setActiveView('breakdowns')}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      View Detailed Breakdowns &rarr;
                    </button>
                  </div>

                  <div className="flex flex-col gap-6">
                    <RevealCard delay={0.05} className="w-full">
                      <BhutanDzongkhagMap dzongkhagData={dzongkhagData} />
                    </RevealCard>
                    <RevealCard delay={0.12}>
                      <YearlyTrendChart yearlyData={yearlyData} />
                    </RevealCard>
                  </div>
                </section>
              )}

            {activeView === 'breakdowns' && (
              <div className="space-y-6">
                {(selectedCategories.includes('age_group') ||
                  selectedCategories.includes('distribution_by_sex')) && (
                  <section className="space-y-4">
                    <h2 className="text-xl font-bold text-slate-900">H1. Demographic Distribution</h2>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4 lg:gap-6">
                      {selectedCategories.includes('age_group') && (
                        <ChartCard
                          title="Age Distribution of Cases"
                          subtitle={'Age Group Breakdown (' + selectedPeriod + ')'}
                        >
                          {ageData.length === 0 ? (
                            <EmptyState period={selectedPeriod} />
                          ) : (
                            <div className="h-[240px] sm:h-[300px] lg:h-[350px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                  data={ageData}
                                  margin={{ top: 10, right: 16, left: -10, bottom: 25 }}
                                >
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                  <XAxis
                                    dataKey="name"
                                    tick={{ fontSize: 12, fill: '#475569' }}
                                    interval={0}
                                    angle={-15}
                                    textAnchor="end"
                                  />
                                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                                  <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0' }} />
                                  <Bar dataKey="value" name="Cases" maxBarSize={44}>
                                    {ageData.map((_, i) => (
                                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                                    ))}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </ChartCard>
                      )}

                      {selectedCategories.includes('distribution_by_sex') && (
                        <ChartCard
                          title="Distribution by Sex"
                          subtitle={'Gender Distribution (' + selectedPeriod + ')'}
                        >
                          {sexData.length === 0 ? (
                            <EmptyState period={selectedPeriod} />
                          ) : (
                            <div className="h-[240px] sm:h-[300px] lg:h-[350px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                  data={sexData}
                                  margin={{ top: 10, right: 16, left: -10, bottom: 25 }}
                                >
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                  <XAxis dataKey="name" tick={{ fontSize: 13, fill: '#475569' }} />
                                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                                  <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0' }} />
                                  <Bar dataKey="value" name="Cases" maxBarSize={56}>
                                    {sexData.map((_, i) => (
                                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                                    ))}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </ChartCard>
                      )}
                    </div>
                  </section>
                )}

                {(selectedCategories.includes('mode_of_transmission') ||
                  selectedCategories.includes('modes_of_diagnosis')) && (
                  <section className="space-y-4">
                    <h2 className="text-xl font-bold text-slate-900">
                      H2. Transmission &amp; Diagnosis Pathways
                    </h2>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4 lg:gap-6">
                      {selectedCategories.includes('mode_of_transmission') && (
                        <ChartCard
                          title="Mode of Transmission"
                          subtitle={'Transmission Distribution (' + selectedPeriod + ')'}
                        >
                          {transmissionData.length === 0 ? (
                            <EmptyState period={selectedPeriod} />
                          ) : (
                            <div className="h-[240px] sm:h-[300px] lg:h-[350px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                  data={transmissionData}
                                  layout="vertical"
                                  margin={{ left: 10, right: 20 }}
                                >
                                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                                  <XAxis type="number" tick={{ fontSize: 12, fill: '#475569' }} />
                                  <YAxis
                                    type="category"
                                    dataKey="name"
                                    width={175}
                                    tick={{ fontSize: 12, fill: '#334155' }}
                                  />
                                  <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0' }} />
                                  <Bar dataKey="value" name="Cases" maxBarSize={26}>
                                    {transmissionData.map((_, i) => (
                                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                                    ))}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </ChartCard>
                      )}

                      {selectedCategories.includes('modes_of_diagnosis') && (
                        <ChartCard
                          title="Modes of Diagnosis"
                          subtitle={'Detection Pathways (' + selectedPeriod + ')'}
                        >
                          {diagnosisData.length === 0 ? (
                            <EmptyState period={selectedPeriod} />
                          ) : (
                            <div className="h-[240px] sm:h-[300px] lg:h-[350px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                  data={diagnosisData}
                                  layout="vertical"
                                  margin={{ left: 10, right: 20 }}
                                >
                                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                                  <XAxis type="number" tick={{ fontSize: 12, fill: '#475569' }} />
                                  <YAxis
                                    type="category"
                                    dataKey="name"
                                    width={185}
                                    tick={{ fontSize: 12, fill: '#334155' }}
                                  />
                                  <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0' }} />
                                  <Bar dataKey="value" name="Cases" maxBarSize={26}>
                                    {diagnosisData.map((_, i) => (
                                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                                    ))}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </ChartCard>
                      )}
                    </div>
                  </section>
                )}
                {selectedCategories.includes('occupational_background') && (
                  <section className="space-y-4">
                    <h2 className="text-xl font-bold text-slate-900">
                      H3. Occupational Background at Detection
                    </h2>
                    <ChartCard
                      title="Occupational Distribution"
                      subtitle={'Cases by Occupation at Time of Diagnosis (' + selectedPeriod + ')'}
                    >
                      {occupationData.length === 0 ? (
                        <EmptyState period={selectedPeriod} />
                      ) : (
                        <div className="h-[240px] sm:h-[300px] lg:h-[350px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={occupationData}
                              margin={{ top: 10, right: 20, left: -10, bottom: 50 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis
                                dataKey="name"
                                tick={{ fontSize: 12, fill: '#475569' }}
                                interval={0}
                                angle={-20}
                                textAnchor="end"
                              />
                              <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                              <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0' }} />
                              <Bar dataKey="value" name="Cases" maxBarSize={42}>
                                {occupationData.map((_, i) => (
                                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </ChartCard>
                  </section>
                )}

                <section className="space-y-4">
                  <h2 className="text-xl font-bold text-slate-900">
                    H4. Care Cascade &amp; Treatment Coverage
                  </h2>

                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 sm:p-5 lg:p-6">
                    <p className="text-base font-bold text-slate-800 mb-4">
                      National Care Cascade Summary ({selectedPeriod})
                    </p>
                    <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                      <TintedSummaryBox
                        label="Total PLHIV in Country"
                        value={plhivInCountry.toLocaleString()}
                        bg="bg-blue-50/80"
                        text="text-blue-700"
                      />
                      <TintedSummaryBox
                        label="PLHIV Living on ART"
                        value={plhivOnArt.toLocaleString()}
                        bg="bg-emerald-50/80"
                        text="text-emerald-700"
                      />
                      <TintedSummaryBox
                        label="PLHIV Without ART"
                        value={plhivWithoutArt.toLocaleString()}
                        bg="bg-rose-50/80"
                        text="text-rose-700"
                      />
                      <TintedSummaryBox
                        label="ART Coverage Rate"
                        value={artCoveragePct + '%'}
                        bg="bg-amber-50/80"
                        text="text-amber-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <DonutCard
                      question="Are PLHIV receiving ART?"
                      subtitle="ART Coverage in Country"
                      yesLabel="With ART"
                      noLabel="Without ART"
                      yesVal={plhivOnArt}
                      noVal={plhivWithoutArt}
                    />
                    <DonutCard
                      question="PLHIV Status Breakdown"
                      subtitle="Living in Country vs. Attrition"
                      yesLabel="In Country"
                      noLabel="Died / Left"
                      yesVal={plhivInCountry}
                      noVal={attritionTotal || totalDeaths}
                    />
                    <DonutCard
                      question="Survival Among Reported Cases"
                      subtitle="Alive vs. Reported Deaths"
                      yesLabel="Alive"
                      noLabel="Deaths"
                      yesVal={Math.max(0, cumulativeCases - totalDeaths)}
                      noVal={totalDeaths}
                    />
                    <DonutCard
                      question="Case Composition"
                      subtitle="Existing vs. Newly Detected"
                      yesLabel="Prior Cases"
                      noLabel="New Cases"
                      yesVal={Math.max(0, cumulativeCases - newCases)}
                      noVal={newCases}
                    />
                  </div>
                </section>
              </div>
            )}
            </TabContentTransition>
          </main>
        </div>
      </div>
    </div>
  );
}

