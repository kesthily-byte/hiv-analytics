'use client';

import React, { useRef } from 'react';
import {
  DzongkhagGridRow,
  EditableCol,
  EDITABLE_COLS,
} from './dzongkhagConstants';

type Props = {
  grid: DzongkhagGridRow[];
  isEditing: boolean;
  onCellChange: (rowIdx: number, col: EditableCol, val: string) => void;
  onRegionChange: (rowIdx: number, region: string) => void;
  onPasteColumns: (startRow: number, startCol: EditableCol, rawText: string) => void;
};

export default function DzongkhagExcelTable({
  grid,
  isEditing,
  onCellChange,
  onRegionChange,
  onPasteColumns,
}: Props) {
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const focusCell = (rowIdx: number, colIdx: number) => {
    if (rowIdx < 0 || rowIdx >= grid.length) return;
    if (colIdx < 0 || colIdx >= EDITABLE_COLS.length) return;
    const key = rowIdx + '-' + EDITABLE_COLS[colIdx];
    const el = inputRefs.current[key];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
    } else if (e.key === 'ArrowRight') {
      if (e.currentTarget.selectionStart === e.currentTarget.value.length) {
        e.preventDefault();
        focusCell(rowIdx, colIdx + 1);
      }
    } else if (e.key === 'ArrowLeft') {
      if (e.currentTarget.selectionStart === 0) {
        e.preventDefault();
        focusCell(rowIdx, colIdx - 1);
      }
    }
  };

  const handlePaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    rowIdx: number,
    col: EditableCol
  ) => {
    const text = e.clipboardData.getData('text');
    if (text.includes('\n') || text.includes('\t')) {
      e.preventDefault();
      onPasteColumns(rowIdx, col, text);
    }
  };

  // Column totals
  const sumCol = (col: EditableCol) =>
    grid.reduce((acc, r) => acc + (Number(r[col]) || 0), 0);

  const totNatMale = sumCol('national_male');
  const totNatFemale = sumCol('national_female');
  const totNatAll = totNatMale + totNatFemale;

  const totLhakMale = sumCol('lhaksam_male');
  const totLhakFemale = sumCol('lhaksam_female');
  const totLhakAll = totLhakMale + totLhakFemale;

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-sm select-none whitespace-nowrap">
        <thead>
          <tr className="bg-slate-200 text-slate-700 text-xs uppercase border-b border-slate-300">
            <th rowSpan={2} className="border-r border-slate-300 px-2 py-2 text-center w-10">#</th>
            <th rowSpan={2} className="border-r border-slate-300 px-3 py-2 text-left min-w-[150px]">
              Dzongkhag / Location
            </th>
            <th rowSpan={2} className="border-r border-slate-300 px-2 py-2 text-left w-28">
              Region
            </th>
            <th colSpan={3} className="border-r border-slate-300 px-3 py-1.5 text-center bg-blue-100 text-blue-950">
              National HIV Cases
            </th>
            <th colSpan={3} className="px-3 py-1.5 text-center bg-emerald-100 text-emerald-950">
              Lhak-Sam Members
            </th>
          </tr>
          <tr className="bg-slate-100 text-slate-700 text-xs font-bold border-b border-slate-300">
            <th className="border-r border-slate-300 px-3 py-1.5 text-right w-24 bg-blue-50">Male</th>
            <th className="border-r border-slate-300 px-3 py-1.5 text-right w-24 bg-blue-50">Female</th>
            <th className="border-r border-slate-300 px-3 py-1.5 text-right w-24 bg-blue-100/70">Total</th>
            <th className="border-r border-slate-300 px-3 py-1.5 text-right w-24 bg-emerald-50">Male</th>
            <th className="border-r border-slate-300 px-3 py-1.5 text-right w-24 bg-emerald-50">Female</th>
            <th className="px-3 py-1.5 text-right w-24 bg-emerald-100/70">Total</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-300">
          {grid.map((row, rowIdx) => {
            const natRowTotal = (Number(row.national_male) || 0) + (Number(row.national_female) || 0);
            const lhakRowTotal = (Number(row.lhaksam_male) || 0) + (Number(row.lhaksam_female) || 0);
            const isAbroad = row.dzongkhag === 'India,USA,Aus';

            return (
              <tr
                key={row.dzongkhag}
                className={isAbroad ? 'bg-amber-50/50 font-medium' : 'hover:bg-slate-50'}
              >
                <td className="border-r border-slate-300 px-2 py-1 text-center text-xs font-mono text-slate-500 bg-slate-100">
                  {rowIdx + 1}
                </td>
                <td className="border-r border-slate-300 px-3 py-1 font-medium text-slate-800">
                  {row.dzongkhag}
                </td>
                <td className="border-r border-slate-300 px-1 py-0.5">
                  <select
                    disabled={!isEditing}
                    value={row.region}
                    onChange={(e) => onRegionChange(rowIdx, e.target.value)}
                    className="w-full bg-transparent px-1 py-1 text-xs text-slate-600 focus:outline-none"
                  >
                    <option value="Western">Western</option>
                    <option value="Central">Central</option>
                    <option value="Southern">Southern</option>
                    <option value="Eastern">Eastern</option>
                    <option value="Abroad">Abroad</option>
                  </select>
                </td>

                {/* National Male & Female */}
                {(['national_male', 'national_female'] as EditableCol[]).map((col, idxOffset) => {
                  const colIdx = idxOffset;
                  return (
                    <td key={col} className="border-r border-slate-300 p-0">
                      <input
                        ref={(el) => {
                          inputRefs.current[rowIdx + '-' + col] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        disabled={!isEditing}
                        value={row[col]}
                        onFocus={(e) => e.target.select()}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                        onPaste={(e) => handlePaste(e, rowIdx, col)}
                        onChange={(e) =>
                          onCellChange(rowIdx, col, e.target.value.replace(/[^0-9]/g, ''))
                        }
                        className="w-full px-3 py-1.5 text-right font-mono text-slate-900 bg-white focus:outline-none focus:bg-blue-50 focus:ring-2 focus:ring-inset focus:ring-blue-600 disabled:bg-slate-50"
                      />
                    </td>
                  );
                })}

                {/* Auto-calculated National Total */}
                <td className="border-r border-slate-300 px-3 py-1.5 text-right font-mono font-bold text-blue-900 bg-blue-50/50">
                  {natRowTotal}
                </td>

                {/* Lhak-Sam Male & Female */}
                {(['lhaksam_male', 'lhaksam_female'] as EditableCol[]).map((col, idxOffset) => {
                  const colIdx = idxOffset + 2;
                  return (
                    <td key={col} className="border-r border-slate-300 p-0">
                      <input
                        ref={(el) => {
                          inputRefs.current[rowIdx + '-' + col] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        disabled={!isEditing}
                        value={row[col]}
                        onFocus={(e) => e.target.select()}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                        onPaste={(e) => handlePaste(e, rowIdx, col)}
                        onChange={(e) =>
                          onCellChange(rowIdx, col, e.target.value.replace(/[^0-9]/g, ''))
                        }
                        className="w-full px-3 py-1.5 text-right font-mono text-slate-900 bg-white focus:outline-none focus:bg-emerald-50 focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:bg-slate-50"
                      />
                    </td>
                  );
                })}

                {/* Auto-calculated Lhak-Sam Total */}
                <td className="px-3 py-1.5 text-right font-mono font-bold text-emerald-900 bg-emerald-50/50">
                  {lhakRowTotal}
                </td>
              </tr>
            );
          })}
        </tbody>

        <tfoot>
          <tr className="bg-slate-200 font-mono font-bold text-slate-900 border-t-2 border-slate-400">
            <td colSpan={3} className="border-r border-slate-300 px-3 py-2.5 text-right font-sans text-xs uppercase">
              Total (20 Dzongkhags + Abroad):
            </td>
            <td className="border-r border-slate-300 px-3 py-2.5 text-right">{totNatMale}</td>
            <td className="border-r border-slate-300 px-3 py-2.5 text-right">{totNatFemale}</td>
            <td className="border-r border-slate-300 px-3 py-2.5 text-right bg-blue-100 text-blue-950">
              {totNatAll}
            </td>
            <td className="border-r border-slate-300 px-3 py-2.5 text-right">{totLhakMale}</td>
            <td className="border-r border-slate-300 px-3 py-2.5 text-right">{totLhakFemale}</td>
            <td className="px-3 py-2.5 text-right bg-emerald-100 text-emerald-950">
              {totLhakAll}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
