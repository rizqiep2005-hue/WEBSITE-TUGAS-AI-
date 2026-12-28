import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  PiggyBank,
  Calendar,
  CheckCircle2,
  History,
  ArrowDownToLine,
} from 'lucide-react';
import {
  addSavingsLogApi,
  createSavingsTargetApi,
  deleteSavingsLogApi,
  deleteSavingsTargetApi,
  getSavingsApi,
  updateSavingsTargetApi,
} from '../controllers/savingsController';
import { formatDateID, formatRupiah, getTodayISO } from '../component/Format';
import { Modal } from '../component/Modal';
import { ConfirmDialog } from '../component/ConfirmDialog';
import type { SavingsSummary, SavingsTarget } from '../types';

export function SavingsPage() {
  const [targets, setTargets] = useState<SavingsTarget[]>([]);
  const [summary, setSummary] = useState<SavingsSummary>({
    total_terkumpul: 0,
    total_target: 0,
    jumlah_target: 0,
    jumlah_tercapai: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Target modal
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<SavingsTarget | null>(null);
  const [namaTarget, setNamaTarget] = useState('');
  const [targetNominal, setTargetNominal] = useState('');
  const [deadline, setDeadline] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Deposit / logs modal
  const [activeTargetId, setActiveTargetId] = useState<string | null>(null);
  const [setorTanggal, setSetorTanggal] = useState(getTodayISO());
  const [setorNominal, setSetorNominal] = useState('');
  const [setorCatatan, setSetorCatatan] = useState('');
  const [logError, setLogError] = useState('');
  const [savingLog, setSavingLog] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<SavingsTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getSavingsApi();
      setTargets(res.targets);
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat target tabungan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeTarget = targets.find((t) => t.target_id === activeTargetId) ?? null;

  const openCreateTarget = () => {
    setEditingTarget(null);
    setNamaTarget('');
    setTargetNominal('');
    setDeadline('');
    setFormError('');
    setTargetModalOpen(true);
  };

  const openEditTarget = (t: SavingsTarget) => {
    setEditingTarget(t);
    setNamaTarget(t.nama_target);
    setTargetNominal(String(t.target_nominal));
    setDeadline(t.deadline || '');
    setFormError('');
    setTargetModalOpen(true);
  };

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const nominal = Number(targetNominal);
    if (!Number.isFinite(nominal) || nominal <= 0) {
      setFormError('Target nominal harus lebih dari 0.');
      return;
    }

    setSaving(true);
    try {
      if (editingTarget) {
        await updateSavingsTargetApi(editingTarget.target_id, {
          nama_target: namaTarget,
          target_nominal: nominal,
          deadline,
        });
      } else {
        await createSavingsTargetApi({
          nama_target: namaTarget,
          target_nominal: nominal,
          deadline,
        });
      }
      setTargetModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan target tabungan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTarget = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSavingsTargetApi(deleteTarget.target_id);
      if (activeTargetId === deleteTarget.target_id) setActiveTargetId(null);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus target tabungan.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const openDepositModal = (t: SavingsTarget) => {
    setActiveTargetId(t.target_id);
    setSetorTanggal(getTodayISO());
    setSetorNominal('');
    setSetorCatatan('');
    setLogError('');
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTarget) return;
    setLogError('');
    const nominal = Number(setorNominal);
    if (!Number.isFinite(nominal) || nominal <= 0) {
      setLogError('Nominal setoran harus lebih dari 0.');
      return;
    }

    setSavingLog(true);
    try {
      await addSavingsLogApi(activeTarget.target_id, {
        tanggal: setorTanggal,
        nominal_setor: nominal,
        catatan: setorCatatan,
      });
      setSetorNominal('');
      setSetorCatatan('');
      await loadData();
    } catch (err) {
      setLogError(err instanceof Error ? err.message : 'Gagal menambahkan setoran.');
    } finally {
      setSavingLog(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    try {
      await deleteSavingsLogApi(logId);
      await loadData();
    } catch (err) {
      setLogError(err instanceof Error ? err.message : 'Gagal menghapus setoran.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Target Tabungan
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Wujudkan tujuan finansial Anda dengan riwayat setoran terpisah & rapi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateTarget}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Target Baru</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Tabungan Terkumpul
          </p>
          <p className="text-xl font-extrabold text-teal-700 tabular-nums mt-1">
            {formatRupiah(summary.total_terkumpul)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Target
          </p>
          <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {formatRupiah(summary.total_target)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Target Tercapai
          </p>
          <p className="text-xl font-extrabold text-emerald-600 tabular-nums mt-1">
            {summary.jumlah_tercapai} / {summary.jumlah_target}
          </p>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
          ))}
        </div>
      ) : targets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 mx-auto flex items-center justify-center mb-3">
            <PiggyBank className="w-6 h-6" />
          </div>
          <p className="text-slate-700 font-semibold">Belum ada target tabungan</p>
          <p className="text-sm text-slate-400 mt-1">
            Mulai buat target seperti Dana Darurat, Liburan, atau Laptop Baru.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {targets.map((t) => {
            const achieved = t.status === 'tercapai';
            return (
              <div
                key={t.target_id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          achieved
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-teal-50 text-teal-600'
                        }`}
                      >
                        {achieved ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <PiggyBank className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">{t.nama_target}</h3>
                        {t.deadline ? (
                          <p className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3" />
                            {formatDateID(t.deadline)}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400 mt-0.5">Tanpa deadline</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditTarget(t)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-teal-50 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(t)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                        {formatRupiah(t.nominal_terkumpul)}
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {t.persentase}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          achieved ? 'bg-emerald-500' : 'bg-teal-600'
                        }`}
                        style={{ width: `${t.persentase}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 mt-1.5">
                      <span>Target {formatRupiah(t.target_nominal)}</span>
                      <span
                        className={`font-semibold ${
                          achieved ? 'text-emerald-600' : 'text-slate-600'
                        }`}
                      >
                        {achieved ? 'Tercapai!' : `Kurang ${formatRupiah(t.sisa_target)}`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openDepositModal(t)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    <span>Setor / Riwayat ({t.logs.length})</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Target Create/Edit Modal */}
      <Modal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        title={editingTarget ? 'Edit Target Tabungan' : 'Target Tabungan Baru'}
      >
        <form onSubmit={handleSaveTarget} className="space-y-4">
          {formError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nama Target
            </label>
            <input
              type="text"
              required
              value={namaTarget}
              onChange={(e) => setNamaTarget(e.target.value)}
              placeholder="Contoh: Dana Darurat"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Target Nominal (Rp)
            </label>
            <input
              type="number"
              required
              min={1}
              value={targetNominal}
              onChange={(e) => setTargetNominal(e.target.value)}
              placeholder="Contoh: 10000000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Deadline (opsional)
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setTargetModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Target'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Deposit & Logs Modal */}
      <Modal
        open={Boolean(activeTarget)}
        onClose={() => setActiveTargetId(null)}
        title={activeTarget?.nama_target ?? 'Setoran Tabungan'}
        subtitle={
          activeTarget
            ? `Terkumpul ${formatRupiah(activeTarget.nominal_terkumpul)} dari ${formatRupiah(
                activeTarget.target_nominal
              )} (${activeTarget.persentase}%)`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {activeTarget && (
          <div className="space-y-6">
            {/* Add Deposit Form */}
            <form
              onSubmit={handleAddLog}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3"
            >
              <p className="text-sm font-bold text-slate-900">Tambah Setoran</p>
              {logError && (
                <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {logError}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tanggal Setor
                  </label>
                  <input
                    type="date"
                    required
                    value={setorTanggal}
                    onChange={(e) => setSetorTanggal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nominal Setor (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={setorNominal}
                    onChange={(e) => setSetorNominal(e.target.value)}
                    placeholder="Contoh: 250000"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm tabular-nums"
                  />
                </div>
              </div>
              <input
                type="text"
                value={setorCatatan}
                onChange={(e) => setSetorCatatan(e.target.value)}
                placeholder="Catatan (opsional), misal: Setoran gaji bulan ini"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingLog}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {savingLog ? 'Menyimpan...' : 'Catat Setoran'}
                </button>
              </div>
            </form>

            {/* History */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <History className="w-4 h-4 text-slate-500" />
                <h4 className="text-sm font-bold text-slate-900">
                  Riwayat Setoran ({activeTarget.logs.length})
                </h4>
              </div>
              {activeTarget.logs.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-xl">
                  Belum ada riwayat setoran untuk target ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                  {activeTarget.logs.map((log) => (
                    <div
                      key={log.log_id}
                      className="flex items-center justify-between gap-3 px-4 py-3 bg-white"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-emerald-600 tabular-nums">
                          +{formatRupiah(log.nominal_setor)}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {formatDateID(log.tanggal)}
                          {log.catatan ? ` • ${log.catatan}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.log_id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Hapus setoran"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTarget}
        title="Hapus Target Tabungan"
        description={`Yakin ingin menghapus target "${deleteTarget?.nama_target}" beserta seluruh riwayat setorannya?`}
        loading={deleting}
      />
    </div>
  );
}
