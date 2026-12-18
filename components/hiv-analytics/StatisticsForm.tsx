'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { hivSupabase as supabase } from '@/lib/hivSupabase';

export interface BreakdownSection {
  category: string;
  title: string;
  autoPercent: boolean;
  items: { code: string; name: string }[];
}

const DEFAULT_SECTIONS: BreakdownSection[] = [
  {
    category: 'national_overview',
    title: 'Key Indicators (Sidebar Summary & Care Continuum)',
    autoPercent: false,
    items: [
      { code: 'CUMULATIVE_CASES', name: 'Cumulative Cases' },
      { code: 'PLHIV_IN_COUNTRY', name: 'PLHIV in Country' },
      { code: 'PLHIV_ON_ART', name: 'Total PLHIV Living in the Country with ART' },
      { code: 'PLHIV_WITHOUT_ART', name: 'Total PLHIV Living in the Country without ART' },
      { code: 'PLHIV_EVER_ON_ART', name: 'Total PLHIV Ever Put on ART' },
      { code: 'TOTAL_DEATHS', name: 'Total Deaths (Including Non-Bhutanese)' },
      { code: 'DEATHS_ON_ART', name: 'Total Died on ART' },
      { code: 'NON_COMPLIANCE', name: 'Total Non-Compliance Case' },
      { code: 'LIVING_OUTSIDE', name: 'Bhutanese National Living Outside with HIV/AIDS' },
    ],
  },

  {
    category: 'age_group',
    title: 'H1. Age Group Distribution',
    autoPercent: true,
    items: [
      { code: 'AGE_0_14', name: '0–14 Years' },
      { code: 'AGE_15_24', name: '15–24 Years' },
      { code: 'AGE_25_34', name: '25–34 Years' },
      { code: 'AGE_35_49', name: '35–49 Years' },
      { code: 'AGE_50_PLUS', name: '50+ Years' },
    ],
  },
  {
    category: 'distribution_by_sex',
    title: 'H1. Distribution by Sex',
    autoPercent: true,
    items: [
      { code: 'SEX_MALE', name: 'Male' },
      { code: 'SEX_FEMALE', name: 'Female' },
      { code: 'SEX_TRANSGENDER', name: 'Transgender' },
    ],
  },
  {
    category: 'mode_of_transmission',
    title: 'H2. Mode of Transmission',
    autoPercent: true,
    items: [
      { code: 'TRANS_SEXUAL', name: 'Sexual Route' },
      { code: 'TRANS_MTCT', name: 'Mother-to-Child Transmission (MTCT)' },
      { code: 'TRANS_BLOOD', name: 'Blood Transfusion / Medical' },
      { code: 'TRANS_IDU', name: 'Injecting Drug Use (IDU)' },
      { code: 'TRANS_UNKNOWN', name: 'Unknown / Under Investigation' },
    ],
  },
  {
    category: 'occupational_background',
    title: 'H3. Occupational Background',
    autoPercent: true,
    items: [
      { code: 'OCC_FARMER', name: 'Farmer / Agriculture' },
      { code: 'OCC_HOUSEWIFE', name: 'Housewife / Homemaker' },
      { code: 'OCC_CIVIL_SERVANT', name: 'Civil Servant / Corporate' },
      { code: 'OCC_BUSINESS', name: 'Business / Private Sector' },
      { code: 'OCC_ARMED_FORCES', name: 'Armed Forces / Uniformed' },
      { code: 'OCC_STUDENT', name: 'Student' },
      { code: 'OCC_UNEMPLOYED', name: 'Unemployed / Minor' },
      { code: 'OCC_OTHER', name: 'Others' },
    ],
  },
  {
    category: 'modes_of_diagnosis',
    title: 'H2. Modes of Diagnosis (Detection Pathways)',
    autoPercent: true,
    items: [
      { code: 'DIAG_MEDICAL_SCREENING', name: 'Medical Screening / Clinical Suspicion' },
      { code: 'DIAG_CONTACT_TRACING', name: 'Contact Tracing / Partner Notification' },
      { code: 'DIAG_VCT_HCT', name: 'Voluntary Counseling & Testing (VCT/HCT)' },
      { code: 'DIAG_ANC', name: 'Antenatal Care (ANC) Screening' },
      { code: 'DIAG_PRE_EMPLOYMENT', name: 'Pre-Employment / Travel / Forces Screening' },
      { code: 'DIAG_SURVEY', name: 'Survey / Sentinel Surveillance' },
      { code: 'DIAG_BLOOD_DONOR', name: 'Blood Donor Screening' },
      { code: 'DIAG_CONSTRUCTION', name: 'Construction Site Screening' },
    ],
  },
];

interface RowState {
  category: string;
  indicator_code: string;
  indicator_name: string;
  value: string;
  percentage: string;
  notes: string;
  isCustom?: boolean;
}
type PeriodOption = 'Mid-Year (June)' | 'Year-End (December)';

const YEARS_LIST = Array.from({ length: 16 }, (_, i) => 2011 + i);

export default function StatisticsForm() {
  const [year, setYear] = useState<number>(2026);
  const [periodType, setPeriodType] = useState<PeriodOption>('Mid-Year (June)');
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [rows, setRows] = useState<RowState[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const reportingPeriodLabel = `${periodType === 'Mid-Year (June)' ? 'June' : 'December'} ${year}`;

  useEffect(() => {
    let isMounted = true;

    async function loadPeriodData() {
      setLoading(true);
      setStatusMsg(null);

      const { data, error } = await supabase
        .from('hiv_statistics')
        .select('*')
        .eq('year', year)
        .eq('reporting_period', reportingPeriodLabel);

      if (!isMounted) return;

      if (error) {
        setStatusMsg({ type: 'error', text: `Failed to load records: ${error.message}` });
      }

      const existingMap = new Map<string, any>();
      (data || []).forEach((item) => {
        existingMap.set(`${item.category}::${item.indicator_code}`, item);
      });

      const mergedRows: RowState[] = [];

      DEFAULT_SECTIONS.forEach((sec) => {
        sec.items.forEach((item) => {
          const key = `${sec.category}::${item.code}`;
          const found = existingMap.get(key);
          mergedRows.push({
            category: sec.category,
            indicator_code: item.code,
            indicator_name: found?.indicator_name || item.name,
            value: found?.value !== undefined && found?.value !== null ? String(found.value) : '',
            percentage: found?.percentage !== undefined && found?.percentage !== null ? String(found.percentage) : '',
            notes: found?.notes || '',
          });
          existingMap.delete(key);
        });
      });

      existingMap.forEach((found) => {
        mergedRows.push({
          category: found.category,
          indicator_code: found.indicator_code,
          indicator_name: found.indicator_name,
          value: found?.value !== undefined && found?.value !== null ? String(found.value) : '',
          percentage: found?.percentage !== undefined && found?.percentage !== null ? String(found.percentage) : '',
          notes: found?.notes || '',
          isCustom: true,
        });
      });

      setRows(mergedRows);
      setLoading(false);
    }

    loadPeriodData();
    return () => {
      isMounted = false;
    };
  }, [year, reportingPeriodLabel]);

  const sectionTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    rows.forEach((r) => {
      const num = parseFloat(r.value);
      if (!isNaN(num)) {
        totals[r.category] = (totals[r.category] || 0) + num;
      }
    });
    return totals;
  }, [rows]);

  const updateRow = (index: number, field: keyof RowState, val: string) => {
    setRows((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: val };
      return updated;
    });
  };

  const addCustomRow = (category: string) => {
    const customCode = `CUSTOM_${Date.now()}`;
    setRows((prev) => [
      ...prev,
      {
        category,
        indicator_code: customCode,
        indicator_name: '',
        value: '',
        percentage: '',
        notes: '',
        isCustom: true,
      },
    ]);
  };

  const removeCustomRow = (index: number) => {
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setStatusMsg(null);

    const payload = rows
      .filter((r) => r.value.trim() !== '' && r.indicator_name.trim() !== '')
      .map((r) => {
        const secDef = DEFAULT_SECTIONS.find((s) => s.category === r.category);
        const numericVal = Number(r.value);
        const total = sectionTotals[r.category] || 0;

        let computedPct: number | null = r.percentage.trim() !== '' ? Number(r.percentage) : null;
        if (secDef?.autoPercent && total > 0 && computedPct === null) {
          computedPct = Number(((numericVal / total) * 100).toFixed(1));
        }

        return {
          year,
          reporting_period: reportingPeriodLabel,
          category: r.category,
          indicator_code: r.indicator_code,
          indicator_name: r.indicator_name.trim(),
          value: numericVal,
          percentage: computedPct,
          notes: r.notes.trim() || null,
        };
      });

    if (payload.length === 0) {
      setStatusMsg({ type: 'error', text: 'Enter at least one numeric value before saving.' });
      setSaving(false);
      return;
    }

    const { error } = await supabase
      .from('hiv_statistics')
      .upsert(payload, { onConflict: 'year,reporting_period,category,indicator_code' });

    if (error) {
      setStatusMsg({ type: 'error', text: `Save failed: ${error.message}` });
    } else {
      setStatusMsg({
        type: 'success',
        text: `Successfully saved ${payload.length} records for ${reportingPeriodLabel}.`,
      });
    }

    setSaving(false);
  };

  const visibleSections =
    activeFilter === 'ALL'
      ? DEFAULT_SECTIONS
      : DEFAULT_SECTIONS.filter((s) => s.category === activeFilter);
  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-3.5 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 w-full">
          <div className="w-full">
            <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">
              Reporting Year
            </label>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-sm font-medium text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {YEARS_LIST.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full">
            <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">
              Bi-Annual Period
            </label>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:inline-grid sm:grid-cols-2 rounded-lg border border-gray-300 overflow-hidden w-full sm:w-auto">
              {(['Mid-Year (June)', 'Year-End (December)'] as PeriodOption[]).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setPeriodType(period)}
                  className={`px-4 py-2 text-sm font-medium transition cursor-pointer ${
                    periodType === period
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full">
            <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">
              Filter Breakdown Table
            </label>
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3.5 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="ALL">All Breakdown Tables (6)</option>
              {DEFAULT_SECTIONS.map((s) => (
                <option key={s.category} value={s.category}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving || loading}
          className="w-full sm:w-auto bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-lg text-sm shadow-sm transition cursor-pointer"
        >
          {saving ? 'Saving...' : `Save ${reportingPeriodLabel} Data`}
        </button>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-xl text-sm font-medium border ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}
      {loading ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-sm text-gray-500">
          Loading {reportingPeriodLabel} records...
        </div>
      ) : (
        <div className="space-y-6">
          {visibleSections.map((section) => {
            const sectionTotal = sectionTotals[section.category] || 0;
            const sectionRowIndices = rows
              .map((r, idx) => ({ r, idx }))
              .filter(({ r }) => r.category === section.category);

            return (
              <div
                key={section.category}
                className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-gray-800">{section.title}</h3>
                    <p className="text-xs text-gray-500">
                      Category: <span className="font-mono text-gray-700">{section.category}</span>
                      {section.autoPercent && (
                        <span> &bull; Section Total: {sectionTotal.toLocaleString()}</span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addCustomRow(section.category)}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    + Add Indicator Row
                  </button>
                </div>

                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-[700px] text-sm text-left whitespace-nowrap">
                    <thead className="bg-gray-50/70 text-xs uppercase text-gray-500 border-b border-gray-200">
                      <tr>
                        <th className="px-5 py-2.5 w-2/5">Indicator / Sub-Category</th>
                        <th className="px-4 py-2.5 w-36">Cases / Value</th>
                        <th className="px-4 py-2.5 w-32">Share (%)</th>
                        <th className="px-4 py-2.5">Notes (Optional)</th>
                        <th className="px-3 py-2.5 w-16"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {sectionRowIndices.map(({ r, idx }) => {
                        const numVal = parseFloat(r.value);
                        const autoPct =
                          section.autoPercent && sectionTotal > 0 && !isNaN(numVal)
                            ? ((numVal / sectionTotal) * 100).toFixed(1)
                            : '';

                        return (
                          <tr key={r.indicator_code} className="hover:bg-gray-50/60">
                            <td className="px-5 py-2.5 font-medium text-gray-800">
                              {r.isCustom ? (
                                <input
                                  type="text"
                                  value={r.indicator_name}
                                  onChange={(e) => updateRow(idx, 'indicator_name', e.target.value)}
                                  placeholder="Enter indicator name..."
                                  className="w-full border border-gray-300 rounded-md px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                                />
                              ) : (
                                r.indicator_name
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              <input
                                type="number"
                                step="any"
                                value={r.value}
                                onChange={(e) => updateRow(idx, 'value', e.target.value)}
                                placeholder="0"
                                className="w-full border border-gray-300 rounded-md px-2.5 py-1.5 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                              />
                            </td>
                            <td className="px-4 py-2.5">
                              <input
                                type="number"
                                step="0.1"
                                value={r.percentage}
                                onChange={(e) => updateRow(idx, 'percentage', e.target.value)}
                                placeholder={autoPct || '—'}
                                className="w-full border border-gray-300 rounded-md px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                              />
                            </td>
                            <td className="px-4 py-2.5">
                              <input
                                type="text"
                                value={r.notes}
                                onChange={(e) => updateRow(idx, 'notes', e.target.value)}
                                placeholder="Optional note..."
                                className="w-full border border-gray-300 rounded-md px-2.5 py-1.5 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                              />
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              {r.isCustom && (
                                <button
                                  type="button"
                                  onClick={() => removeCustomRow(idx)}
                                  className="text-xs text-red-600 hover:text-red-800 font-medium cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || loading}
              className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold px-6 py-2.5 rounded-lg text-sm shadow-sm transition cursor-pointer"
            >
              {saving ? 'Saving...' : `Save ${reportingPeriodLabel} Data`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
