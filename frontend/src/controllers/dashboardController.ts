import { apiRequest } from './apiClient';
import type { DashboardData } from '../types';

export async function getDashboardApi(params: {
  bulan?: string;
  start_date?: string;
  end_date?: string;
  group_by: 'harian' | 'mingguan' | 'bulanan';
}): Promise<DashboardData> {
  const qs = new URLSearchParams();
  if (params.bulan) qs.set('bulan', params.bulan);
  if (params.start_date) qs.set('start_date', params.start_date);
  if (params.end_date) qs.set('end_date', params.end_date);
  qs.set('group_by', params.group_by);
  return apiRequest(`/dashboard?${qs.toString()}`);
}
