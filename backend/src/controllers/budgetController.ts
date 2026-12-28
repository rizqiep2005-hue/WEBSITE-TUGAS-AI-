import crypto from 'crypto';
import { Response, NextFunction } from 'express';
import { db } from '../config/spreadsheetDb';
import { AppError } from '../middleware/errorMiddleware';
import type { AuthRequest } from '../middleware/authMiddleware';

function currentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function isValidMonth(val: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(val);
}

export function getBudgetStatus(
  terpakai: number,
  batasNominal: number,
  warningPercent: number
): 'aman' | 'peringatan' | 'over_budget' {
  const pct = batasNominal > 0 ? (terpakai / batasNominal) * 100 : 0;
  if (pct >= 100) return 'over_budget';
  if (pct >= warningPercent) return 'peringatan';
  return 'aman';
}

export function listBudgets(req: AuthRequest, res: Response): void {
  const userId = req.user!.user_id;
  const bulanTahun = String(req.query.bulan_tahun ?? '').trim() || currentMonth();

  const data = db.read();
  const categories = new Map(
    data.categories.filter((c) => c.user_id === userId).map((c) => [c.category_id, c])
  );

  // Sum actual spending per category for the selected month
  const spentByCategory = new Map<string, number>();
  for (const tx of data.transactions) {
    if (
      tx.user_id === userId &&
      tx.tipe === 'pengeluaran' &&
      tx.tanggal.startsWith(bulanTahun)
    ) {
      spentByCategory.set(tx.category_id, (spentByCategory.get(tx.category_id) ?? 0) + tx.nominal);
    }
  }

  let totalBatas = 0;
  let totalTerpakai = 0;

  const budgets = data.budgets
    .filter((b) => b.user_id === userId && b.bulan_tahun === bulanTahun)
    .map((b) => {
      const cat = categories.get(b.category_id);
      const terpakai = spentByCategory.get(b.category_id) ?? 0;
      const persentase = b.batas_nominal > 0 ? Math.round((terpakai / b.batas_nominal) * 100) : 0;
      const status = getBudgetStatus(terpakai, b.batas_nominal, b.batas_peringatan_persen);
      totalBatas += b.batas_nominal;
      totalTerpakai += terpakai;

      return {
        ...b,
        nama_kategori: cat?.nama_kategori ?? 'Tidak diketahui',
        warna_kategori: cat?.warna ?? '#64748b',
        ikon_kategori: cat?.ikon ?? 'tag',
        terpakai,
        sisa: b.batas_nominal - terpakai,
        persentase,
        status,
      };
    })
    .sort((a, b) => b.persentase - a.persentase);

  res.json({
    bulan_tahun: bulanTahun,
    budgets,
    summary: {
      total_batas: totalBatas,
      total_terpakai: totalTerpakai,
      total_sisa: totalBatas - totalTerpakai,
      persentase: totalBatas > 0 ? Math.round((totalTerpakai / totalBatas) * 100) : 0,
      jumlah_peringatan: budgets.filter((b) => b.status === 'peringatan').length,
      jumlah_over_budget: budgets.filter((b) => b.status === 'over_budget').length,
    },
  });
}

export async function createBudget(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const categoryId = String(req.body?.category_id ?? '').trim();
    const bulanTahun = String(req.body?.bulan_tahun ?? '').trim();
    const batasNominal = Number(req.body?.batas_nominal);
    const rawWarn =
      req.body?.batas_peringatan_persen === undefined || req.body?.batas_peringatan_persen === ''
        ? 80
        : Number(req.body?.batas_peringatan_persen);

    if (!categoryId) {
      throw new AppError(400, 'Kategori pengeluaran wajib dipilih.');
    }
    if (!isValidMonth(bulanTahun)) {
      throw new AppError(400, 'Format bulan_tahun harus YYYY-MM.');
    }
    if (!Number.isFinite(batasNominal) || batasNominal <= 0) {
      throw new AppError(400, 'Batas nominal harus lebih dari 0.');
    }
    if (!Number.isFinite(rawWarn) || rawWarn < 1 || rawWarn > 100) {
      throw new AppError(400, 'Batas peringatan harus di antara 1 hingga 100%.');
    }

    const created = await db.mutate((data) => {
      const category = data.categories.find(
        (c) => c.category_id === categoryId && c.user_id === userId
      );
      if (!category) {
        throw new AppError(404, 'Kategori tidak ditemukan.');
      }
      if (category.tipe !== 'pengeluaran') {
        throw new AppError(400, 'Budget hanya dapat dibuat untuk kategori pengeluaran.');
      }

      const duplicate = data.budgets.find(
        (b) =>
          b.user_id === userId &&
          b.category_id === categoryId &&
          b.bulan_tahun === bulanTahun
      );
      if (duplicate) {
        throw new AppError(
          409,
          `Budget untuk kategori "${category.nama_kategori}" pada bulan ${bulanTahun} sudah ada.`
        );
      }

      const row = {
        budget_id: `bdg_${crypto.randomUUID()}`,
        user_id: userId,
        category_id: categoryId,
        bulan_tahun: bulanTahun,
        batas_nominal: Math.round(batasNominal),
        batas_peringatan_persen: Math.round(rawWarn),
      };
      data.budgets.push(row);
      return row;
    });

    res.status(201).json({ budget: created });
  } catch (err) {
    next(err);
  }
}

export async function updateBudget(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const budgetId = req.params.id;
    const batasNominal = Number(req.body?.batas_nominal);
    const rawWarn =
      req.body?.batas_peringatan_persen === undefined || req.body?.batas_peringatan_persen === ''
        ? 80
        : Number(req.body?.batas_peringatan_persen);

    if (!Number.isFinite(batasNominal) || batasNominal <= 0) {
      throw new AppError(400, 'Batas nominal harus lebih dari 0.');
    }
    if (!Number.isFinite(rawWarn) || rawWarn < 1 || rawWarn > 100) {
      throw new AppError(400, 'Batas peringatan harus di antara 1 hingga 100%.');
    }

    const updated = await db.mutate((data) => {
      const target = data.budgets.find(
        (b) => b.budget_id === budgetId && b.user_id === userId
      );
      if (!target) {
        throw new AppError(404, 'Budget tidak ditemukan.');
      }

      target.batas_nominal = Math.round(batasNominal);
      target.batas_peringatan_persen = Math.round(rawWarn);
      return target;
    });

    res.json({ budget: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const budgetId = req.params.id;

    await db.mutate((data) => {
      const exists = data.budgets.some(
        (b) => b.budget_id === budgetId && b.user_id === userId
      );
      if (!exists) {
        throw new AppError(404, 'Budget tidak ditemukan.');
      }
      data.budgets = data.budgets.filter(
        (b) => !(b.budget_id === budgetId && b.user_id === userId)
      );
    });

    res.json({ message: 'Budget berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}
