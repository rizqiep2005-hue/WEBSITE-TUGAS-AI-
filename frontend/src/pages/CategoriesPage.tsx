import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  createCategoryApi,
  deleteCategoryApi,
  getCategoriesApi,
  updateCategoryApi,
} from '../controllers/categoryController';
import { CATEGORY_COLORS, CATEGORY_ICONS, CategoryIcon } from '../component/CategoryIcon';
import { Modal } from '../component/Modal';
import { ConfirmDialog } from '../component/ConfirmDialog';
import type { Category, CategoryType } from '../types';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState<CategoryType>('pengeluaran');
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [nama, setNama] = useState('');
  const [tipe, setTipe] = useState<CategoryType>('pengeluaran');
  const [warna, setWarna] = useState(CATEGORY_COLORS[0]);
  const [ikon, setIkon] = useState(CATEGORY_ICONS[0].key);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    setPageError('');
    try {
      const data = await getCategoriesApi();
      setCategories(data);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal memuat kategori.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setNama('');
    setTipe(activeTab);
    setWarna(activeTab === 'pengeluaran' ? '#ef4444' : '#10b981');
    setIkon(activeTab === 'pengeluaran' ? 'utensils' : 'briefcase');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setNama(cat.nama_kategori);
    setTipe(cat.tipe);
    setWarna(cat.warna || CATEGORY_COLORS[0]);
    setIkon(cat.ikon || 'tag');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editing) {
        await updateCategoryApi(editing.category_id, {
          nama_kategori: nama,
          tipe,
          warna,
          ikon,
        });
      } else {
        await createCategoryApi({
          nama_kategori: nama,
          tipe,
          warna,
          ikon,
        });
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan kategori.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setPageError('');
    try {
      await deleteCategoryApi(deleteTarget.category_id);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal menghapus kategori.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = categories.filter((c) => c.tipe === activeTab);
  const countExpense = categories.filter((c) => c.tipe === 'pengeluaran').length;
  const countIncome = categories.filter((c) => c.tipe === 'pemasukan').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Kategori</h1>
          <p className="text-sm text-slate-500 mt-1">
            Atur kategori pemasukan dan pengeluaran lengkap dengan warna & ikon.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {pageError && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {pageError}
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex p-1 bg-white rounded-xl border border-slate-200/80">
        <button
          type="button"
          onClick={() => setActiveTab('pengeluaran')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'pengeluaran'
              ? 'bg-rose-50 text-rose-700'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Pengeluaran ({countExpense})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pemasukan')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'pemasukan'
              ? 'bg-emerald-50 text-emerald-700'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Pemasukan ({countIncome})
        </button>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-20 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center">
          <p className="text-slate-500 text-sm">
            Belum ada kategori {activeTab}. Tambahkan kategori pertama Anda!
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((cat) => (
            <div
              key={cat.category_id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between hover:border-slate-300 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: cat.warna || '#64748b' }}
                >
                  <CategoryIcon name={cat.ikon} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{cat.nama_kategori}</p>
                  <span
                    className={`inline-block text-[11px] font-semibold capitalize px-2 py-0.5 rounded-full mt-0.5 ${
                      cat.tipe === 'pemasukan'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {cat.tipe}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="p-2 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-teal-50 transition-colors cursor-pointer"
                  title="Edit kategori"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(cat)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Hapus kategori"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kategori' : 'Tambah Kategori'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Tipe Kategori
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['pengeluaran', 'pemasukan'] as CategoryType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTipe(t)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition-all capitalize cursor-pointer ${
                    tipe === t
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

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nama Kategori
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Kopi & Nongkrong"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Warna
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setWarna(hex)}
                  className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                    warna === hex ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Pilih warna ${hex}`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Ikon
            </label>
            <div className="grid grid-cols-6 gap-2">
              {CATEGORY_ICONS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIkon(key)}
                  title={label}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all cursor-pointer ${
                    ikon === key
                      ? 'border-teal-600 bg-teal-50 text-teal-700'
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>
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
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Kategori"
        description={`Yakin ingin menghapus kategori "${deleteTarget?.nama_kategori}"? Kategori yang sudah dipakai transaksi atau budget tidak dapat dihapus.`}
        loading={deleting}
      />
    </div>
  );
}
