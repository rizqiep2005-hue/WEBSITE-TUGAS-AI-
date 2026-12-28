import { apiRequest } from './apiClient';
import type { CategoryType, Transaction, TransactionSummary } from '../types';

export interface TransactionFilters {
  bulan?: string;
  start_date?: string;
  end_date?: string;
  tipe?: CategoryType | '';
  category_id?: string;
  search?: string;
}

export async function getTransactionsApi(
  filters: TransactionFilters
): Promise<{ transactions: Transaction[]; summary: TransactionSummary }> {
  const params = new URLSearchParams();
  if (filters.bulan) params.set('bulan', filters.bulan);
  if (filters.start_date) params.set('start_date', filters.start_date);
  if (filters.end_date) params.set('end_date', filters.end_date);
  if (filters.tipe) params.set('tipe', filters.tipe);
  if (filters.category_id) params.set('category_id', filters.category_id);
  if (filters.search) params.set('search', filters.search);

  const query = params.toString();
  return apiRequest(`/transactions${query ? `?${query}` : ''}`);
}

export async function createTransactionApi(payload: {
  category_id: string;
  tanggal: string;
  tipe: CategoryType;
  nominal: number;
  catatan: string;
}): Promise<Transaction> {
  const data = await apiRequest<{ transaction: Transaction }>('/transactions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.transaction;
}

export async function updateTransactionApi(
  transactionId: string,
  payload: {
    category_id: string;
    tanggal: string;
    tipe: CategoryType;
    nominal: number;
    catatan: string;
  }
): Promise<Transaction> {
  const data = await apiRequest<{ transaction: Transaction }>(
    `/transactions/${transactionId}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.transaction;
}

export async function deleteTransactionApi(transactionId: string): Promise<void> {
  await apiRequest(`/transactions/${transactionId}`, { method: 'DELETE' });
}
