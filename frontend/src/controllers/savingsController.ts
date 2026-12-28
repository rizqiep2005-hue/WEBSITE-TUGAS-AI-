import { apiRequest } from './apiClient';
import type { SavingsSummary, SavingsTarget } from '../types';

export async function getSavingsApi(): Promise<{
  targets: SavingsTarget[];
  summary: SavingsSummary;
}> {
  return apiRequest('/savings');
}

export async function createSavingsTargetApi(payload: {
  nama_target: string;
  target_nominal: number;
  deadline: string;
}): Promise<void> {
  await apiRequest('/savings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateSavingsTargetApi(
  targetId: string,
  payload: { nama_target: string; target_nominal: number; deadline: string }
): Promise<void> {
  await apiRequest(`/savings/${targetId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteSavingsTargetApi(targetId: string): Promise<void> {
  await apiRequest(`/savings/${targetId}`, { method: 'DELETE' });
}

export async function addSavingsLogApi(
  targetId: string,
  payload: { tanggal: string; nominal_setor: number; catatan: string }
): Promise<void> {
  await apiRequest(`/savings/${targetId}/logs`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteSavingsLogApi(logId: string): Promise<void> {
  await apiRequest(`/savings/logs/${logId}`, { method: 'DELETE' });
}
