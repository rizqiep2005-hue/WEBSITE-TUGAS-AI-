export type CategoryType = 'pemasukan' | 'pengeluaran';
export type SavingsStatus = 'berjalan' | 'tercapai';
export type BudgetStatus = 'aman' | 'peringatan' | 'over_budget';

export interface User {
  user_id: string;
  nama: string;
  email: string;
  created_at: string;
}

export interface Category {
  category_id: string;
  user_id: string;
  nama_kategori: string;
  tipe: CategoryType;
  warna: string;
  ikon: string;
}

export interface Transaction {
  transaction_id: string;
  user_id: string;
  category_id: string;
  tanggal: string;
  tipe: CategoryType;
  nominal: number;
  catatan: string;
  created_at: string;
  updated_at: string;
  nama_kategori: string;
  warna_kategori: string;
  ikon_kategori: string;
}

export interface TransactionSummary {
  total_pemasukan: number;
  total_pengeluaran: number;
  saldo_bersih: number;
  jumlah_transaksi: number;
}

export interface Budget {
  budget_id: string;
  user_id: string;
  category_id: string;
  bulan_tahun: string;
  batas_nominal: number;
  batas_peringatan_persen: number;
  nama_kategori: string;
  warna_kategori: string;
  ikon_kategori: string;
  terpakai: number;
  sisa: number;
  persentase: number;
  status: BudgetStatus;
}

export interface BudgetSummary {
  total_batas: number;
  total_terpakai: number;
  total_sisa: number;
  persentase: number;
  jumlah_peringatan: number;
  jumlah_over_budget: number;
}

export interface SavingsLog {
  log_id: string;
  user_id: string;
  target_id: string;
  tanggal: string;
  nominal_setor: number;
  catatan: string;
}

export interface SavingsTarget {
  target_id: string;
  user_id: string;
  nama_target: string;
  target_nominal: number;
  nominal_terkumpul: number;
  deadline: string;
  status: SavingsStatus;
  persentase: number;
  sisa_target: number;
  logs: SavingsLog[];
}

export interface SavingsSummary {
  total_terkumpul: number;
  total_target: number;
  jumlah_target: number;
  jumlah_tercapai: number;
}

export interface CashflowPoint {
  key: string;
  label: string;
  pemasukan: number;
  pengeluaran: number;
}

export interface ExpenseCategorySlice {
  category_id: string;
  nama_kategori: string;
  warna: string;
  ikon: string;
  total: number;
  persentase: number;
}

export interface DashboardData {
  filter: {
    bulan: string;
    start_date: string;
    end_date: string;
    group_by: 'harian' | 'mingguan' | 'bulanan';
    budget_month: string;
  };
  summary: {
    total_pemasukan: number;
    total_pengeluaran: number;
    saldo_bersih: number;
    total_tabungan: number;
    jumlah_transaksi: number;
  };
  cashflow: CashflowPoint[];
  expense_by_category: ExpenseCategorySlice[];
  budgets: Array<{
    budget_id: string;
    category_id: string;
    nama_kategori: string;
    warna_kategori: string;
    batas_nominal: number;
    batas_peringatan_persen: number;
    terpakai: number;
    persentase: number;
    status: BudgetStatus;
  }>;
  savings_targets: Array<{
    target_id: string;
    nama_target: string;
    target_nominal: number;
    nominal_terkumpul: number;
    deadline: string;
    status: SavingsStatus;
    persentase: number;
  }>;
  recent_transactions: Transaction[];
}
