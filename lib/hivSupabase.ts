import { createClient } from '@supabase/supabase-js';

const hivSupabaseUrl = process.env.NEXT_PUBLIC_HIV_SUPABASE_URL!;
const hivSupabaseAnonKey = process.env.NEXT_PUBLIC_HIV_SUPABASE_ANON_KEY!;

export const hivSupabase = createClient(hivSupabaseUrl, hivSupabaseAnonKey);

export type HivStatRow = {
  id: number;
  year: number | null;
  reporting_period: string;
  category: string;
  indicator_code: string;
  indicator_name: string;
  value: number;
  percentage: number | null;
  notes: string | null;
};

export type DzongkhagStat = {
  dzongkhag: string;
  region: string;
  national_hiv_cases: number;
  lhaksam_members: number;
};

export type YearlyCaseStat = {
  year: number;
  new_cases: number;
  cumulative_cases: number;
  notes?: string | null;
};
