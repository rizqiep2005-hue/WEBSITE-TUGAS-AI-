export type CategoryType = 'pemasukan' | 'pengeluaran';
export type SavingsStatus = 'berjalan' | 'tercapai';

export interface UserRow {
  user_id: string;
  nama: string;
  email: string;
  password_hash: string;
  salt: string;
  created_at: string;
}

export interface SessionRow {
  session_id: string;
  user_id: string;
  created_at: string;
  expires_at: string;
}

export interface CategoryRow {
  category_id: string;
  user_id: string;
  nama_kategori: string;
  tipe: CategoryType;
  warna: string;
  ikon: string;
}

export interface TransactionRow {
  transaction_id: string;
  user_id: string;
  category_id: string;
  tanggal: string; // YYYY-MM-DD
  tipe: CategoryType;
  nominal: number;
  catatan: string;
  created_at: string;
  updated_at: string;
}

export interface BudgetRow {
  budget_id: string;
  user_id: string;
  category_id: string;
  bulan_tahun: string; // YYYY-MM
  batas_nominal: number;
  batas_peringatan_persen: number; // 1-100, default 80
}

export interface SavingsTargetRow {
  target_id: string;
  user_id: string;
  nama_target: string;
  target_nominal: number;
  nominal_terkumpul: number;
  deadline: string; // YYYY-MM-DD or ''
  status: SavingsStatus;
}

export interface SavingsLogRow {
  log_id: string;
  user_id: string;
  target_id: string;
  tanggal: string; // YYYY-MM-DD
  nominal_setor: number;
  catatan: string;
}

export interface PublicUser {
  user_id: string;
  nama: string;
  email: string;
  created_at: string;
}

export interface DatabaseSchema {
  users: UserRow[];
  sessions: SessionRow[];
  categories: CategoryRow[];
  transactions: TransactionRow[];
  budgets: BudgetRow[];
  savings_targets: SavingsTargetRow[];
  savings_logs: SavingsLogRow[];
}

export type SheetName = keyof DatabaseSchema;
