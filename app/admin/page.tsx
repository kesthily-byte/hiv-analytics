'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  hivSupabase,
  HivStatRow,
  DzongkhagStat,
  YearlyCaseStat,
} from '@/lib/hivSupabase';
import StatisticsForm from '@/components/hiv-analytics/StatisticsForm';
import DzongkhagForm from '@/components/hiv-analytics/DzongkhagForm';
import YearlyForm from '@/components/hiv-analytics/YearlyForm';

type Tab = 'statistics' | 'dzongkhag' | 'yearly';

export default function HivAdminPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('statistics');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [recentStats, setRecentStats] = useState<HivStatRow[]>([]);
  const [dzongkhagRows, setDzongkhagRows] = useState<DzongkhagStat[]>([]);
  const [yearlyRows, setYearlyRows] = useState<YearlyCaseStat[]>([]);

  const fetchAllData = async () => {
    const [statsRes, dzRes, yrRes] = await Promise.all([
      hivSupabase
        .from('hiv_statistics')
        .select('*')
        .order('id', { ascending: false })
        .limit(15),
      hivSupabase
        .from('hiv_dzongkhag_data')
        .select('*')
        .order('dzongkhag', { ascending: true }),
      hivSupabase
        .from('hiv_yearly_cases')
        .select('*')
        .order('year', { ascending: false }),
    ]);

    if (statsRes.data) setRecentStats(statsRes.data);
    if (dzRes.data) setDzongkhagRows(dzRes.data);
    if (yrRes.data) setYearlyRows(yrRes.data);
  };

  useEffect(() => {
    hivSupabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace('/login');
      } else {
        setCheckingAuth(false);
        fetchAllData();
      }
    });
  }, [router]);

  const handleLogout = async () => {
    await hivSupabase.auth.signOut();
    router.replace('/login');
  };

  const handleNotify = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Verifying session...
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900">
      <header className="bg-emerald-800 text-white shadow">
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">HIV Analytics — Data Entry</h1>
            <p className="text-xs text-emerald-100">
              Manage indicators, Dzongkhag data, and annual case trends
            </p>
          </div>
          <div className="flex w-full sm:w-auto flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link
              href="/"
              className="px-4 py-2 text-center text-sm font-medium bg-emerald-700 hover:bg-emerald-600 rounded-lg"
            >
              ← Public Dashboard
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full sm:w-auto px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
        {toast && (
          <div
            className={`p-4 rounded-lg border text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-red-50 border-red-300 text-red-800'
            }`}
          >
            {toast.text}
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab('statistics')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              activeTab === 'statistics'
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            1. HIV Statistics ({recentStats.length})
          </button>

          <button
            onClick={() => setActiveTab('dzongkhag')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              activeTab === 'dzongkhag'
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            2. Dzongkhag Data ({dzongkhagRows.length})
          </button>

          <button
            onClick={() => setActiveTab('yearly')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              activeTab === 'yearly'
                ? 'bg-emerald-700 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            3. Yearly Cases ({yearlyRows.length})
          </button>
        </div>

        {activeTab === 'statistics' && <StatisticsForm />}

        {activeTab === 'dzongkhag' && (
          <DzongkhagForm
            rows={dzongkhagRows}
            onSaved={fetchAllData}
            onNotify={handleNotify}
          />
        )}

        {activeTab === 'yearly' && (
          <YearlyForm
            rows={yearlyRows}
            onSaved={fetchAllData}
            onNotify={handleNotify}
          />
        )}
      </main>
    </div>
  );
}
