'use client';

import React from 'react';
import Link from 'next/link';
import YearlySheet from '@/components/hiv-analytics/YearlySheet';

export default function YearlyAdminPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-emerald-800 text-white shadow">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">Year-Wise HIV Cases Backend (1993–Present)</h1>
            <p className="text-xs text-emerald-100">
              Dedicated data sheet for annual cumulative &amp; auto-subtracted new cases
            </p>
          </div>
          <div className="flex items-center gap-2">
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

      <main className="max-w-3xl mx-auto px-6 py-8">
        <YearlySheet />
      </main>
    </div>
  );
}
