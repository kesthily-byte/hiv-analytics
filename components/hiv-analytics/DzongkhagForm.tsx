'use client';

import React, { useState, useEffect } from 'react';
import { hivSupabase, DzongkhagStat } from '@/lib/hivSupabase';
import {
  DZONGKHAG_LIST,
  DzongkhagGridRow,
  EditableCol,
  EDITABLE_COLS,
} from './dzongkhagConstants';
import DzongkhagExcelTable from './DzongkhagExcelTable';

type DbDzongkhagRow = DzongkhagStat & {
  national_male?: number | null;
  national_female?: number | null;
  lhaksam_male?: number | null;
  lhaksam_female?: number | null;
};

type Props = {
  rows: DbDzongkhagRow[];
  onSaved: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
};

export default function DzongkhagForm({ rows, onSaved, onNotify }: Props) {
  const [grid, setGrid] = useState<DzongkhagGridRow[]>([]);
  const [isEditing, setIsEditing] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const map = new Map<string, DbDzongkhagRow>();
    rows.forEach((r) => {
      map.set(r.dzongkhag.toLowerCase().replace(/[^a-z]/g, ''), r);
    });

    const merged: DzongkhagGridRow[] = DZONGKHAG_LIST.map((item) => {
      const key = item.dzongkhag.toLowerCase().replace(/[^a-z]/g, '');
      const found = map.get(key);
      return {
        dzongkhag: found ? found.dzongkhag : item.dzongkhag,
        region: found ? found.region : item.region,
        national_male: String(found?.national_male ?? 0),
        national_female: String(found?.national_female ?? 0),
        lhaksam_male: String(found?.lhaksam_male ?? 0),
        lhaksam_female: String(found?.lhaksam_female ?? 0),
      };
    });

    setGrid(merged);
  }, [rows]);

  const handleCellChange = (rowIdx: number, col: EditableCol, val: string) => {
    setGrid((prev) =>
      prev.map((row, idx) => (idx === rowIdx ? { ...row, [col]: val } : row))
    );
  };

  const handleRegionChange = (rowIdx: number, region: string) => {
    setGrid((prev) =>
      prev.map((row, idx) => (idx === rowIdx ? { ...row, region } : row))
    );
  };

  const handlePasteColumns = (
    startRow: number,
    startCol: EditableCol,
    rawText: string
  ) => {
    const startColIdx = EDITABLE_COLS.indexOf(startCol);
    const lines = rawText
      .trim()
      .split(/\r?\n/)
      .map((line) => line.split('\t'));

    setGrid((prev) => {
      const copy = [...prev];
      lines.forEach((cells, rOffset) => {
        const targetRow = startRow + rOffset;
        if (targetRow >= copy.length) return;

        cells.forEach((rawCell, cOffset) => {
          const targetColIdx = startColIdx + cOffset;
          if (targetColIdx >= EDITABLE_COLS.length) return;
          const cleaned = rawCell.replace(/[^0-9]/g, '');
          if (cleaned !== '') {
            const colName = EDITABLE_COLS[targetColIdx];
            copy[targetRow] = { ...copy[targetRow], [colName]: cleaned };
          }
        });
      });
      return copy;
    });

    onNotify('success', 'Pasted ' + lines.length + ' row(s) from Excel!');
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const payload = grid.map((row) => {
      const natMale = Number(row.national_male) || 0;
      const natFemale = Number(row.national_female) || 0;
      const lhakMale = Number(row.lhaksam_male) || 0;
      const lhakFemale = Number(row.lhaksam_female) || 0;

      return {
        dzongkhag: row.dzongkhag,
        region: row.region,
        national_male: natMale,
        national_female: natFemale,
        national_hiv_cases: natMale + natFemale,
        lhaksam_male: lhakMale,
        lhaksam_female: lhakFemale,
        lhaksam_members: lhakMale + lhakFemale,
      };
    });

    const { error } = await hivSupabase
      .from('hiv_dzongkhag_data')
      .upsert(payload, { onConflict: 'dzongkhag' });

    setSaving(false);

    if (error) {
      onNotify('error', 'Error saving data: ' + error.message);
    } else {
      onNotify('success', 'Saved all 20 Dzongkhags + Abroad successfully!');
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
            Dzongkhag & Abroad Data Sheet (Male / Female)
          </h2>
          <p className="text-xs text-slate-600">
            Use <strong>Enter</strong> or <strong>Arrow keys</strong> to move like Excel, or copy Male &amp; Female columns from Excel and press <strong>Ctrl+V</strong>.
          </p>
        </div>

        <div className="flex w-full sm:w-auto flex-col sm:flex-row items-stretch sm:items-center gap-3">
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
              {saving ? 'Saving...' : 'Save All Rows'}
            </button>
          )}
        </div>
      </div>

      <DzongkhagExcelTable
        grid={grid}
        isEditing={isEditing}
        onCellChange={handleCellChange}
        onRegionChange={handleRegionChange}
        onPasteColumns={handlePasteColumns}
      />

      {isEditing && (
        <div className="px-3 sm:px-6 py-4 bg-slate-50 border-t border-slate-300 flex">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto sm:ml-auto px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save All Rows'}
          </button>
        </div>
      )}
    </form>
  );
}
