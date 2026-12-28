import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import {
  createBudgetApi,
  deleteBudgetApi,
  getBudgetsApi,
  updateBudgetApi,
} from '../controllers/budgetController';
import { getCategoriesApi } from '../controllers/categoryController';
import { CategoryIcon } from '../component/CategoryIcon';
import { formatMonthID, formatRupiah, getCurrentMonthISO } from '../component/Format';
import { Modal } from '../component/Modal';
import { ConfirmDialog } from '../component/ConfirmDialog';
import type { Budget, BudgetSummary, Category } from '../types';

export function BudgetsPage() {
  const [bulan, setBulan] = useState(getCurrentMonthISO());
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [summary, setSummary] = useState<BudgetSummary>({
    total_batas: 0,
    total_terpakai: 0,
    total_sisa: 0,
    persentase: 0,
    jumlah_peringatan: 0,
    jumlah_over_budget: 0,
  });
  const [expenseCategories, setExpenseCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [batasNominal, setBatasNominal] = useState('');
  const [warningPercent, setWarningPercent] = useState('80');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [budgetRes, cats] = await Promise.all([
        getBudgetsApi(bulan),
        getCategoriesApi('pengeluaran'),
      ]);
      setBudgets(budgetRes.budgets);
      setSummary(budgetRes.summary);
      setExpenseCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat anggaran.');
    } finally {
      setLoading(false);
    }
  }, [bulan]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const usedCategoryIds = new Set(budgets.map((b) => b.category_id));
  const availableCategories = expenseCategories.filter(
    (c) => !usedCategoryIds.has(c.category_id)
  );

  const openCreate = () => {
    setEditing(null);
    setCategoryId(availableCategories[0]?.category_id ?? '');
    setBatasNominal('');
    setWarningPercent('80');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (budget: Budget) => {
    setEditing(budget);
    setCategoryId(budget.category_id);
    setBatasNominal(String(budget.batas_nominal));
    setWarningPercent(String(budget.batas_peringatan_persen));
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const batas = Number(batasNominal);
    const warn = Number(warningPercent);
    if (!Number.isFinite(batas) || batas <= 0) {
      setFormError('Batas nominal harus lebih dari 0.');
      return;
    }
    if (!Number.isFinite(warn) || warn < 1 || warn > 100) {
      setFormError('Ambang peringatan harus antara 1% hingga 100%.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateBudgetApi(editing.budget_id, {
          batas_nominal: batas,
          batas_peringatan_persen: warn,
        });
      } else {
        await createBudgetApi({
          category_id: categoryId,
          bulan_tahun: bulan,
          batas_nominal: batas,
          batas_peringatan_persen: warn,
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan anggaran.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBudgetApi(deleteTarget.budget_id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus anggaran.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Anggaran Bulanan
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tetapkan batas pengeluaran per kategori dengan ambang peringatan fleksibel.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={bulan}
            onChange={(e) => setBulan(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
          <button
            type="button"
            onClick={openCreate}
            disabled={availableCategories.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Budget</span>
          </button>
        </div>
      </div>

      {/* Overview Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Anggaran • {formatMonthID(bulan)}
            </p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
              {formatRupiah(summary.total_terpakai)}{' '}
              <span className="text-base font-medium text-slate-400">
                / {formatRupiah(summary.total_batas)}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {summary.jumlah_peringatan > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                <AlertTriangle className="w-3.5 h-3.5" />
                {summary.jumlah_peringatan} Peringatan
              </span>
            )}
            {summary.jumlah_over_budget > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                <XCircle className="w-3.5 h-3.5" />
                {summary.jumlah_over_budget} Over Budget
              </span>
            )}
            {summary.total_batas > 0 &&
              summary.jumlah_peringatan === 0 &&
              summary.jumlah_over_budget === 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Semua Aman
                </span>
              )}
          </div>
        </div>

        <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              summary.persentase >= 100
                ? 'bg-rose-500'
                : summary.persentase >= 80
                  ? 'bg-amber-500'
                  : 'bg-teal-600'
            }`}
            style={{ width: `${Math.min(100, summary.persentase)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs font-medium text-slate-500 mt-2">
          <span>{summary.persentase}% terpakai</span>
          <span className={summary.total_sisa < 0 ? 'text-rose-600 font-semibold' : ''}>
            {summary.total_sisa >= 0
              ? `Sisa ${formatRupiah(summary.total_sisa)}`
              : `Melebihi ${formatRupiah(Math.abs(summary.total_sisa))}`}
          </span>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <p className="text-slate-600 font-semibold">
            Belum ada anggaran untuk {formatMonthID(bulan)}
          </p>
          <p className="text-sm text-slate-400 mt-1">
            Tambahkan batas anggaran pengeluaran agar pengeluaran lebih terkontrol.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {budgets.map((b) => {
            const barColor =
              b.status === 'over_budget'
                ? 'bg-rose-500'
                : b.status === 'peringatan'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
            const badgeStyle =
              b.status === 'over_budget'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : b.status === 'peringatan'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            const badgeLabel =
              b.status === 'over_budget'
                ? 'Over Budget'
                : b.status === 'peringatan'
                  ? 'Peringatan'
                  : 'Aman';

            return (
              <div
                key={b.budget_id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: b.warna_kategori || '#64748b' }}
                    >
                      <CategoryIcon name={b.ikon_kategori} className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{b.nama_kategori}</h3>
                      <p className="text-xs text-slate-500">
                        Peringatan di {b.batas_peringatan_persen}%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border mr-1 ${badgeStyle}`}
                    >
                      {badgeLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-teal-50 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(b)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatRupiah(b.terpakai)}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      dari {formatRupiah(b.batas_nominal)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${Math.min(100, b.persentase)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs mt-1.5">
                    <span className="font-semibold text-slate-600">{b.persentase}%</span>
                    <span
                      className={
                        b.sisa < 0 ? 'text-rose-600 font-semibold' : 'text-slate-500'
                      }
                    >
                      {b.sisa >= 0
                        ? `Sisa ${formatRupiah(b.sisa)}`
                        : `Lebih ${formatRupiah(Math.abs(b.sisa))}`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Budget ${editing.nama_kategori}` : 'Tambah Budget Kategori'}
        subtitle={`Periode ${formatMonthID(bulan)}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              {formError}
            </div>
          )}

          {!editing && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Kategori Pengeluaran
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                {availableCategories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.nama_kategori}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Batas Nominal (Rp)
            </label>
            <input
              type="number"
              required
              min={1}
              value={batasNominal}
              onChange={(e) => setBatasNominal(e.target.value)}
              placeholder="Contoh: 1500000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Ambang Peringatan (%) — default 80%
            </label>
            <input
              type="number"
              required
              min={1}
              max={100}
              value={warningPercent}
              onChange={(e) => setWarningPercent(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
            <p className="text-xs text-slate-400 mt-1">
              Warna berubah kuning saat mencapai persentase ini, dan merah saat 100%.
            </p>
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
              {saving ? 'Menyimpan...' : 'Simpan Budget'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Budget"
        description={`Yakin ingin menghapus budget kategori "${deleteTarget?.nama_kategori}" untuk ${formatMonthID(
          bulan
        )}?`}
        loading={deleting}
      />
    </div>
  );
}
