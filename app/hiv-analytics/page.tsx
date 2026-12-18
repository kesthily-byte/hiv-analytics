import {
  hivSupabase,
  HivStatRow,
  DzongkhagStat,
  YearlyCaseStat,
} from '@/lib/hivSupabase';
import HivAnalyticsDashboard from '@/components/hiv-analytics/HivAnalyticsDashboard';

export const revalidate = 60;

export default async function HivAnalyticsPage() {
  const [statsRes, dzongkhagRes, yearlyRes] = await Promise.all([
    hivSupabase
      .from('hiv_statistics')
      .select('year, reporting_period, category, indicator_code, indicator_name, value, percentage')
      .order('year', { ascending: true }),
    hivSupabase
      .from('hiv_dzongkhag_data')
      .select('dzongkhag, region, national_hiv_cases, lhaksam_members')
      .order('dzongkhag', { ascending: true }),
    hivSupabase
      .from('hiv_yearly_cases')
      .select('year, new_cases, cumulative_cases')
      .order('year', { ascending: true }),
  ]);

  if (statsRes.error) {
    return (
      <div className="p-8 text-red-600">
        Failed to load HIV analytics data: {statsRes.error.message}
      </div>
    );
  }

  return (
    <HivAnalyticsDashboard
      initialData={(statsRes.data as HivStatRow[]) || []}
      dzongkhagData={(dzongkhagRes.data as DzongkhagStat[]) || []}
      yearlyData={(yearlyRes.data as YearlyCaseStat[]) || []}
    />
  );
}
