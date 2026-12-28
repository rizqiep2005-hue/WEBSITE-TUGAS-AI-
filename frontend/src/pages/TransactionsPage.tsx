import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
} from 'lucide-react';
import {
  createTransactionApi,
  deleteTransactionApi,
  getTransactionsApi,
  updateTransactionApi,
} from '../controllers/transactionController';
import { getCategoriesApi } from '../controllers/categoryController';
import { CategoryIcon } from '../component/CategoryIcon';
import {
  formatDateID,
  formatRupiah,
  getCurrentMonthISO,
  getTodayISO,
} from '../component/Format';
import { Modal } from '../component/Modal';
import { ConfirmDialog } from '../component/ConfirmDialog';
import type { Category, CategoryType, Transaction, TransactionSummary } from '../types';

export function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>({
    total_pemasukan: 0,
    total_pengeluaran: 0,
    saldo_bersih: 0,
    jumlah_transaksi: 0,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [filterMode, setFilterMode] = useState<'month' | 'range'>('month');
  const [bulan, setBulan] = useState(getCurrentMonthISO());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [tipeFilter, setTipeFilter] = useState<CategoryType | ''>('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [formTipe, setFormTipe] = useState<CategoryType>('pengeluaran');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formTanggal, setFormTanggal] = useState(getTodayISO());
  const [formNominal, setFormNominal] = useState('');
  const [formCatatan, setFormCatatan] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [txRes, cats] = await Promise.all([
        getTransactionsApi({
          bulan: filterMode === 'month' ? bulan : undefined,
          start_date: filterMode === 'range' ? startDate : undefined,
          end_date: filterMode === 'range' ? endDate : undefined,
          tipe: tipeFilter,
          category_id: categoryFilter,
          search,
        }),
        getCategoriesApi(),
      ]);
      setTransactions(txRes.transactions);
      setSummary(txRes.summary);
      setCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat transaksi.');
    } finally {
      setLoading(false);
    }
  }, [filterMode, bulan, startDate, endDate, tipeFilter, categoryFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadData]);

  const categoriesForFormType = categories.filter((c) => c.tipe === formTipe);

  const openCreate = () => {
    setEditing(null);
    const defaultTipe: CategoryType = 'pengeluaran';
    setFormTipe(defaultTipe);
    const firstCat = categories.find((c) => c.tipe === defaultTipe);
    setFormCategoryId(firstCat?.category_id ?? '');
    setFormTanggal(getTodayISO());
    setFormNominal('');
    setFormCatatan('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    setFormTipe(tx.tipe);
    setFormCategoryId(tx.category_id);
    setFormTanggal(tx.tanggal);
    setFormNominal(String(tx.nominal));
    setFormCatatan(tx.catatan);
    setFormError('');
    setModalOpen(true);
  };

  const handleFormTipeChange = (nextTipe: CategoryType) => {
    setFormTipe(nextTipe);
    const firstMatch = categories.find((c) => c.tipe === nextTipe);
    setFormCategoryId(firstMatch?.category_id ?? '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const numericNominal = Number(formNominal);
    if (!Number.isFinite(numericNominal) || numericNominal <= 0) {
      setFormError('Nominal harus lebih dari 0.');
      return;
    }
    if (!formCategoryId) {
      setFormError('Silakan pilih kategori terlebih dahulu.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category_id: formCategoryId,
        tanggal: formTanggal,
        tipe: formTipe,
        nominal: numericNominal,
        catatan: formCatatan,
      };
      if (editing) {
        await updateTransactionApi(editing.transaction_id, payload);
      } else {
        await createTransactionApi(payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTransactionApi(deleteTarget.transaction_id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus transaksi.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Transaksi</h1>
          <p className="text-sm text-slate-500 mt-1">
            Catat dan kelola seluruh pemasukan serta pengeluaran Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Transaksi</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Pemasukan
          </p>
          <p className="text-xl font-extrabold text-emerald-600 tabular-nums mt-1">
            {formatRupiah(summary.total_pemasukan)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Pengeluaran
          </p>
          <p className="text-xl font-extrabold text-rose-600 tabular-nums mt-1">
            {formatRupiah(summary.total_pengeluaran)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Selisih ({summary.jumlah_transaksi} transaksi)
          </p>
          <p
            className={`text-xl font-extrabold tabular-nums mt-1 ${
              summary.saldo_bersih >= 0 ? 'text-teal-700' : 'text-rose-600'
            }`}
          >
            {formatRupiah(summary.saldo_bersih)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 uppercase tracking-wider">
            <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600" />
            <span>Filter Transaksi</span>
          </div>
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100">
            <button
              type="button"
              onClick={() => setFilterMode('month')}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                filterMode === 'month' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Per Bulan
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('range')}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                filterMode === 'range' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Rentang Tanggal
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filterMode === 'month' ? (
            <input
              type="month"
              value={bulan}
              onChange={(e) => setBulan(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          ) : (
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-1">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
              <span className="text-slate-400 text-xs">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>
          )}

          <select
            value={tipeFilter}
            onChange={(e) => {
              setTipeFilter(e.target.value as CategoryType | '');
              setCategoryFilter('');
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            <option value="">Semua Tipe</option>
            <option value="pemasukan">Pemasukan</option>
            <option value="pengeluaran">Pengeluaran</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            <option value="">Semua Kategori</option>
            {categories
              .filter((c) => !tipeFilter || c.tipe === tipeFilter)
              .map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.nama_kategori} ({c.tipe})
                </option>
              ))}
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari catatan / kategori..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Table / List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat transaksi...</div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-slate-600 font-semibold">Belum ada transaksi</p>
            <p className="text-sm text-slate-400 mt-1">
              Klik "Tambah Transaksi" untuk mulai mencatat keuangan Anda.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Tanggal</th>
                  <th className="px-5 py-3.5">Kategori</th>
                  <th className="px-5 py-3.5">Catatan</th>
                  <th className="px-5 py-3.5 text-right">Nominal</th>
                  <th className="px-5 py-3.5 text-right w-24">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.transaction_id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5 text-sm text-slate-600 whitespace-nowrap">
                      {formatDateID(tx.tanggal)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: tx.warna_kategori || '#64748b' }}
                        >
                          <CategoryIcon name={tx.ikon_kategori} className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                          {tx.nama_kategori}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-500 max-w-xs truncate">
                      {tx.catatan || '-'}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-sm font-bold tabular-nums ${
                          tx.tipe === 'pemasukan' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.tipe === 'pemasukan' ? (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                        {tx.tipe === 'pemasukan' ? '+' : '-'}
                        {formatRupiah(tx.nominal)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(tx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-teal-50 cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Transaksi' : 'Tambah Transaksi Baru'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Tipe Transaksi
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['pengeluaran', 'pemasukan'] as CategoryType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleFormTipeChange(t)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition-all capitalize cursor-pointer ${
                    formTipe === t
                      ? t === 'pemasukan'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                        : 'bg-rose-50 border-rose-500 text-rose-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={formTanggal}
                onChange={(e) => setFormTanggal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Kategori
              </label>
              <select
                required
                value={formCategoryId}
                onChange={(e) => setFormCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              >
                {categoriesForFormType.length === 0 ? (
                  <option value="">Belum ada kategori {formTipe}</option>
                ) : (
                  categoriesForFormType.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.nama_kategori}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nominal (Rp)
            </label>
            <input
              type="number"
              required
              min={1}
              step="1"
              value={formNominal}
              onChange={(e) => setFormNominal(e.target.value)}
              placeholder="Contoh: 50000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Catatan (opsional)
            </label>
            <textarea
              rows={2}
              value={formCatatan}
              onChange={(e) => setFormCatatan(e.target.value)}
              placeholder="Contoh: Makan siang bersama tim"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Transaksi"
        description={`Yakin ingin menghapus transaksi ${deleteTarget?.nama_kategori} sebesar ${formatRupiah(
          deleteTarget?.nominal ?? 0
        )}?`}
        loading={deleting}
      />
    </div>
  );
}
