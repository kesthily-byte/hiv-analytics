'use client';

import React, { useState, useEffect, useRef } from 'react';
import { hivSupabase, YearlyCaseStat } from '@/lib/hivSupabase';

type YearlyGridRow = {
  year: number;
  cumulative_cases: string;
  notes: string;
};

type Props = {
  rows: YearlyCaseStat[];
  onSaved: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
};

export default function YearlyForm({ rows, onSaved, onNotify }: Props) {
  const [grid, setGrid] = useState<YearlyGridRow[]>([]);
  const [isEditing, setIsEditing] = useState(true);
  const [saving, setSaving] = useState(false);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    const map = new Map<number, YearlyCaseStat>();
    rows.forEach((r) => map.set(Number(r.year), r));

    const maxDbYear = rows.length
      ? Math.max(...rows.map((r) => Number(r.year)))
      : 2025;
    const endYear = Math.max(2026, maxDbYear);

    const list: YearlyGridRow[] = [];
    for (let yr = 1993; yr <= endYear; yr++) {
      const found = map.get(yr);
      list.push({
        year: yr,
        cumulative_cases: found ? String(found.cumulative_cases ?? 0) : '0',
        notes: found?.notes || '',
      });
    }
    setGrid(list);
  }, [rows]);

  // Calculate New Cases = Current Cumulative - Previous Cumulative
  const computedRows = grid.map((row, idx) => {
    const currCum = Number(row.cumulative_cases) || 0;
    const prevCum = idx === 0 ? 0 : Number(grid[idx - 1].cumulative_cases) || 0;
    const newCases = Math.max(0, currCum - prevCum);
    return { ...row, currCum, newCases };
  });

  const handleAddYear = () => {
    const nextYear =
      grid.length > 0 ? grid[grid.length - 1].year + 1 : 1993;
    const lastCum =
      grid.length > 0 ? grid[grid.length - 1].cumulative_cases : '0';
    setGrid((prev) => [
      ...prev,
      { year: nextYear, cumulative_cases: lastCum, notes: '' },
    ]);
    setIsEditing(true);
  };

  const handleCumChange = (idx: number, val: string) => {
    setGrid((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, cumulative_cases: val } : r))
    );
  };

  const handleNotesChange = (idx: number, val: string) => {
    setGrid((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, notes: val } : r))
    );
  };

  const focusRow = (idx: number) => {
    if (idx < 0 || idx >= grid.length) return;
    const el = inputRefs.current['cum-' + idx];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    idx: number
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      focusRow(idx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusRow(idx - 1);
    }
  };

  const handlePaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    startIdx: number
  ) => {
    const text = e.clipboardData.getData('text');
    if (!text.includes('\n') && !text.includes('\t')) return;

    e.preventDefault();
    const lines = text.trim().split(/\r?\n/);

    setGrid((prev) => {
      const updated = [...prev];
      lines.forEach((line, offset) => {
        const target = startIdx + offset;
        const firstCol = line.split('\t')[0].replace(/[^0-9]/g, '');
        if (firstCol === '') return;

        if (target < updated.length) {
          updated[target] = { ...updated[target], cumulative_cases: firstCol };
        } else {
          const nextYr = updated[updated.length - 1].year + 1;
          updated.push({ year: nextYr, cumulative_cases: firstCol, notes: '' });
        }
      });
      return updated;
    });

    onNotify('success', 'Pasted ' + lines.length + ' year(s) from Excel!');
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const payload = computedRows.map((r) => ({
      year: r.year,
      new_cases: r.newCases,
      cumulative_cases: r.currCum,
      notes: r.notes.trim() || null,
    }));

    const { error } = await hivSupabase
      .from('hiv_yearly_cases')
      .upsert(payload, { onConflict: 'year' });

    setSaving(false);

    if (error) {
      onNotify('error', 'Error saving yearly data: ' + error.message);
    } else {
      onNotify('success', 'Saved all yearly records (1993–' + payload[payload.length - 1].year + ')!');
      setIsEditing(false);
      onSaved();
    }
  };

  return (
    <form
      onSubmit={handleSaveAll}
      className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden"
    >
      <div className="px-3 sm:px-6 py-4 bg-slate-50 border-b border-slate-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Year-Wise HIV Cases Sheet (Since 1993)
          </h2>
          <p className="text-xs text-slate-600">
            Enter or paste <strong>Cumulative Cases</strong>—<strong>Annual New Cases</strong> is auto-subtracted from the previous year.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex w-full sm:w-auto items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={handleAddYear}
            className="w-full sm:w-auto px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
          >
            + Add Next Year
          </button>

          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="w-full sm:w-auto px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-lg shadow-sm"
            >
              Edit Sheet
            </button>
          ) : (
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save All Years'}
            </button>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto max-h-[600px]">
        <table className="w-full min-w-[640px] border-collapse text-sm select-none whitespace-nowrap">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-200 text-slate-700 text-xs font-bold uppercase border-b border-slate-300">
              <th className="border-r border-slate-300 px-3 py-2.5 text-center w-24">Year</th>
              <th className="border-r border-slate-300 px-4 py-2.5 text-right w-48 bg-blue-100/80 text-blue-950">
                Cumulative Cases (Input)
              </th>
              <th className="border-r border-slate-300 px-4 py-2.5 text-right w-48 bg-emerald-100/80 text-emerald-950">
                New Cases (Auto: Curr − Prev)
              </th>
              <th className="px-4 py-2.5 text-left">Notes (Optional)</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-300">
            {computedRows.map((row, idx) => (
              <tr key={row.year} className="hover:bg-slate-50">
                <td className="border-r border-slate-300 px-3 py-1.5 text-center font-mono font-bold text-slate-800 bg-slate-100">
                  {row.year}
                </td>

                <td className="border-r border-slate-300 p-0">
                  <input
                    ref={(el) => {
                      inputRefs.current['cum-' + idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    disabled={!isEditing}
                    value={row.cumulative_cases}
                    onFocus={(e) => e.target.select()}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                    onPaste={(e) => handlePaste(e, idx)}
                    onChange={(e) =>
                      handleCumChange(idx, e.target.value.replace(/[^0-9]/g, ''))
                    }
                    className="w-full px-4 py-1.5 text-right font-mono font-semibold text-slate-900 bg-white focus:outline-none focus:bg-blue-50 focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:bg-slate-50"
                  />
                </td>

                <td className="border-r border-slate-300 px-4 py-1.5 text-right font-mono font-bold text-emerald-800 bg-emerald-50/50">
                  +{row.newCases}
                </td>

                <td className="p-0">
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={row.notes}
                    onChange={(e) => handleNotesChange(idx, e.target.value)}
                    placeholder="Optional note..."
                    className="w-full px-3 py-1.5 text-xs text-slate-700 bg-transparent focus:outline-none focus:bg-white"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isEditing && (
        <div className="px-3 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-300 flex">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto sm:ml-auto px-6 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save All Years'}
          </button>
        </div>
      )}
    </form>
  );
}
