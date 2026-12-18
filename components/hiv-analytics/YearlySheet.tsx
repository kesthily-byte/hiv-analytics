'use client';

import React, { useState, useEffect, useRef } from 'react';
import { hivSupabase } from '@/lib/hivSupabase';

type RowItem = {
  year: number;
  cumulative_cases: string;
  voluntary_testing: string;
};

type ColField = 'cumulative_cases' | 'voluntary_testing';

export default function YearlySheet() {
  const [rows, setRows] = useState<RowItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const loadYearlyData = async () => {
    setLoading(true);
    const { data, error } = await hivSupabase
      .from('hiv_yearly_cases')
      .select('*')
      .order('year', { ascending: true });

    if (error) {
      setToast({ type: 'error', text: 'Error loading data: ' + error.message });
    }

    const dbMap = new Map<number, { cum: number; test: number }>();
    (data || []).forEach((item: any) => {
      dbMap.set(Number(item.year), {
        cum: Number(item.cumulative_cases) || 0,
        test: Number(item.voluntary_testing) || 0,
      });
    });

    const maxYearInDb =
      data && data.length > 0 ? Math.max(...data.map((d: any) => Number(d.year))) : 2026;
    const endYear = Math.max(2026, maxYearInDb);

    const list: RowItem[] = [];
    for (let yr = 1993; yr <= endYear; yr++) {
      const found = dbMap.get(yr);
      list.push({
        year: yr,
        cumulative_cases: found ? String(found.cum) : '0',
        voluntary_testing: found ? String(found.test) : '0',
      });
    }

    setRows(list);
    setLoading(false);
  };

  useEffect(() => {
    loadYearlyData();
  }, []);

  const calculatedRows = rows.map((row, idx) => {
    const cum = Number(row.cumulative_cases) || 0;
    const prevCum = idx === 0 ? 0 : Number(rows[idx - 1].cumulative_cases) || 0;
    const annualNew = Math.max(0, cum - prevCum);
    const testing = Number(row.voluntary_testing) || 0;
    return {
      year: row.year,
      rawCum: row.cumulative_cases,
      rawTesting: row.voluntary_testing,
      cumulative_cases: cum,
      voluntary_testing: testing,
      annualNew,
    };
  });

  const handleAddYear = () => {
    const nextYear = rows.length > 0 ? rows[rows.length - 1].year + 1 : 1993;
    const prevCum = rows.length > 0 ? rows[rows.length - 1].cumulative_cases : '0';
    setRows((prev) => [
      ...prev,
      { year: nextYear, cumulative_cases: prevCum, voluntary_testing: '0' },
    ]);
  };

  const handleCellChange = (idx: number, field: ColField, val: string) => {
    const digits = val.replace(/[^0-9]/g, '');
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: digits } : r))
    );
  };

  const focusCell = (idx: number, field: ColField) => {
    if (idx < 0 || idx >= rows.length) return;
    const el = inputRefs.current[idx + '-' + field];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    idx: number,
    field: ColField
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(idx + 1, field);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(idx - 1, field);
    } else if (e.key === 'ArrowRight' && field === 'cumulative_cases') {
      if (e.currentTarget.selectionStart === e.currentTarget.value.length) {
        e.preventDefault();
        focusCell(idx, 'voluntary_testing');
      }
    } else if (e.key === 'ArrowLeft' && field === 'voluntary_testing') {
      if (e.currentTarget.selectionStart === 0) {
        e.preventDefault();
        focusCell(idx, 'cumulative_cases');
      }
    }
  };

  const handlePaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    startIdx: number,
    startField: ColField
  ) => {
    const text = e.clipboardData.getData('text');
    if (!text.includes('\n') && !text.includes('\t')) return;

    e.preventDefault();
    const lines = text.trim().split(/\r?\n/);

    setRows((prev) => {
      const updated = [...prev];
      lines.forEach((line, offset) => {
        const cols = line.split('\t').map((c) => c.replace(/[^0-9]/g, ''));
        const target = startIdx + offset;

        if (target >= updated.length) {
          const nextYr = updated[updated.length - 1].year + 1;
          updated.push({ year: nextYr, cumulative_cases: '0', voluntary_testing: '0' });
        }

        if (startField === 'cumulative_cases') {
          if (cols[0]) updated[target].cumulative_cases = cols[0];
          if (cols[1]) updated[target].voluntary_testing = cols[1];
        } else if (cols[0]) {
          updated[target].voluntary_testing = cols[0];
        }
      });
      return updated;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);

    const payload = calculatedRows.map((r) => ({
      year: r.year,
      cumulative_cases: r.cumulative_cases,
      new_cases: r.annualNew,
      voluntary_testing: r.voluntary_testing,
    }));

    const { error } = await hivSupabase
      .from('hiv_yearly_cases')
      .upsert(payload, { onConflict: 'year' });

    setSaving(false);

    if (error) {
      setToast({ type: 'error', text: 'Save failed: ' + error.message });
    } else {
      setToast({
        type: 'success',
        text: 'Saved years 1993 to ' + payload[payload.length - 1].year + '!',
      });
      loadYearlyData();
    }
  };
  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading 1993–Present sheet...</div>;
  }

  return (
    <form onSubmit={handleSave} className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden">
      {toast && (
        <div
          className={
            'px-6 py-3 text-sm font-medium border-b ' +
            (toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800')
          }
        >
          {toast.text}
        </div>
      )}

      <div className="px-3 sm:px-6 py-4 bg-slate-50 border-b border-slate-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Year-Wise HIV &amp; Testing Sheet (1993 – {rows[rows.length - 1]?.year})
          </h2>
          <p className="text-xs text-slate-600">
            Enter or paste <strong>Cumulative Cases</strong> and <strong>Voluntary Testing</strong>. Annual New Cases auto-calculates.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex w-full sm:w-auto items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={handleAddYear}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg"
          >
            + Add Year ({(rows[rows.length - 1]?.year || 2026) + 1})
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Yearly Data'}
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto max-h-[620px]">
        <table className="w-full min-w-[640px] border-collapse text-sm select-none whitespace-nowrap">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-200 text-slate-700 text-xs font-bold uppercase border-b border-slate-300">
              <th className="border-r border-slate-300 px-4 py-2.5 text-center w-24">Year</th>
              <th className="border-r border-slate-300 px-4 py-2.5 text-right bg-blue-100/80 text-blue-950">
                Cumulative Cases
              </th>
              <th className="border-r border-slate-300 px-4 py-2.5 text-right bg-emerald-100/80 text-emerald-950">
                Annual New (Auto)
              </th>
              <th className="px-4 py-2.5 text-right bg-purple-100/80 text-purple-950">
                Voluntary Testing
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-300">
            {calculatedRows.map((row, idx) => (
              <tr key={row.year} className="hover:bg-slate-50">
                <td className="border-r border-slate-300 px-4 py-1.5 text-center font-mono font-bold text-slate-800 bg-slate-100">
                  {row.year}
                </td>

                <td className="border-r border-slate-300 p-0">
                  <input
                    ref={(el) => {
                      inputRefs.current[idx + '-cumulative_cases'] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    value={row.rawCum}
                    onFocus={(e) => e.target.select()}
                    onKeyDown={(e) => handleKeyDown(e, idx, 'cumulative_cases')}
                    onPaste={(e) => handlePaste(e, idx, 'cumulative_cases')}
                    onChange={(e) => handleCellChange(idx, 'cumulative_cases', e.target.value)}
                    className="w-full px-4 py-1.5 text-right font-mono font-semibold text-slate-900 bg-white focus:outline-none focus:bg-blue-50 focus:ring-2 focus:ring-inset focus:ring-blue-600"
                  />
                </td>

                <td className="border-r border-slate-300 px-4 py-1.5 text-right font-mono font-bold text-emerald-800 bg-emerald-50/40">
                  +{row.annualNew}
                </td>

                <td className="p-0">
                  <input
                    ref={(el) => {
                      inputRefs.current[idx + '-voluntary_testing'] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    value={row.rawTesting}
                    onFocus={(e) => e.target.select()}
                    onKeyDown={(e) => handleKeyDown(e, idx, 'voluntary_testing')}
                    onPaste={(e) => handlePaste(e, idx, 'voluntary_testing')}
                    onChange={(e) => handleCellChange(idx, 'voluntary_testing', e.target.value)}
                    className="w-full px-4 py-1.5 text-right font-mono font-semibold text-slate-900 bg-white focus:outline-none focus:bg-purple-50 focus:ring-2 focus:ring-inset focus:ring-purple-600"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-3 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-300 flex flex-col-reverse sm:flex-row sm:justify-between items-stretch sm:items-center gap-2">
        <button
          type="button"
          onClick={handleAddYear}
          className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg"
        >
          + Add Next Year
        </button>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Yearly Data'}
        </button>
      </div>
    </form>
  );
}
