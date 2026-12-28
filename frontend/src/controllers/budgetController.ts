import { apiRequest } from './apiClient';
import type { Budget, BudgetSummary } from '../types';

export async function getBudgetsApi(bulanTahun: string): Promise<{
  bulan_tahun: string;
  budgets: Budget[];
  summary: BudgetSummary;
}> {
  return apiRequest(`/budgets?bulan_tahun=${encodeURIComponent(bulanTahun)}`);
}

export async function createBudgetApi(payload: {
  category_id: string;
  bulan_tahun: string;
  batas_nominal: number;
  batas_peringatan_persen: number;
}): Promise<void> {
  await apiRequest('/budgets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateBudgetApi(
  budgetId: string,
  payload: { batas_nominal: number; batas_peringatan_persen: number }
): Promise<void> {
  await apiRequest(`/budgets/${budgetId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteBudgetApi(budgetId: string): Promise<void> {
  await apiRequest(`/budgets/${budgetId}`, { method: 'DELETE' });
}
