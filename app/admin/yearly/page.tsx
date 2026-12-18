'use client';

import React from 'react';
import Link from 'next/link';
import YearlySheet from '@/components/hiv-analytics/YearlySheet';

export default function YearlyAdminPage() {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900">
      <header className="bg-emerald-800 text-white shadow">
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold">Year-Wise HIV Cases Backend (1993–Present)</h1>
            <p className="text-xs text-emerald-100">
              Dedicated data sheet for annual cumulative &amp; auto-subtracted new cases
            </p>
          </div>
          <div className="flex w-full sm:w-auto flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <Link
              href="/admin"
              className="px-3 py-1.5 text-xs font-medium bg-emerald-900/60 hover:bg-emerald-900 rounded-lg"
            >
              Main Admin
            </Link>
            <Link
              href="/"
              className="px-3 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-600 rounded-lg"
            >
              Public Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        <YearlySheet />
      </main>
    </div>
  );
}
