import crypto from 'crypto';
import { Response, NextFunction } from 'express';
import { db } from '../config/spreadsheetDb';
import type { CategoryType } from '../config/types';
import { AppError } from '../middleware/errorMiddleware';
import type { AuthRequest } from '../middleware/authMiddleware';

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isCategoryType(val: unknown): val is CategoryType {
  return val === 'pemasukan' || val === 'pengeluaran';
}

export function listTransactions(req: AuthRequest, res: Response): void {
  const userId = req.user!.user_id;
  const bulan = String(req.query.bulan ?? '').trim(); // YYYY-MM
  const startDate = String(req.query.start_date ?? '').trim();
  const endDate = String(req.query.end_date ?? '').trim();
  const tipe = String(req.query.tipe ?? '').trim();
  const categoryId = String(req.query.category_id ?? '').trim();
  const search = String(req.query.search ?? '').trim().toLowerCase();

  const data = db.read();
  const categoryMap = new Map(
    data.categories.filter((c) => c.user_id === userId).map((c) => [c.category_id, c])
  );

  const filtered = data.transactions
    .filter((t) => {
      if (t.user_id !== userId) return false;
      if (startDate && t.tanggal < startDate) return false;
      if (endDate && t.tanggal > endDate) return false;
      if (!startDate && !endDate && bulan && !t.tanggal.startsWith(bulan)) return false;
      if (isCategoryType(tipe) && t.tipe !== tipe) return false;
      if (categoryId && t.category_id !== categoryId) return false;
      if (search) {
        const catName = categoryMap.get(t.category_id)?.nama_kategori.toLowerCase() ?? '';
        const note = t.catatan.toLowerCase();
        if (!catName.includes(search) && !note.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
      return b.created_at.localeCompare(a.created_at);
    });

  let totalPemasukan = 0;
  let totalPengeluaran = 0;

  const transactions = filtered.map((t) => {
    if (t.tipe === 'pemasukan') totalPemasukan += t.nominal;
    else totalPengeluaran += t.nominal;
    const cat = categoryMap.get(t.category_id);
    return {
      ...t,
      nama_kategori: cat?.nama_kategori ?? 'Tidak diketahui',
      warna_kategori: cat?.warna ?? '#64748b',
      ikon_kategori: cat?.ikon ?? 'tag',
    };
  });

  res.json({
    transactions,
    summary: {
      total_pemasukan: totalPemasukan,
      total_pengeluaran: totalPengeluaran,
      saldo_bersih: totalPemasukan - totalPengeluaran,
      jumlah_transaksi: transactions.length,
    },
  });
}

export async function createTransaction(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const categoryId = String(req.body?.category_id ?? '').trim();
    const tanggal = String(req.body?.tanggal ?? '').trim();
    const tipe = req.body?.tipe;
    const nominal = Number(req.body?.nominal);
    const catatan = String(req.body?.catatan ?? '').trim();

    if (!categoryId) {
      throw new AppError(400, 'Kategori wajib dipilih.');
    }
    if (!isValidDate(tanggal)) {
      throw new AppError(400, 'Format tanggal harus YYYY-MM-DD.');
    }
    if (!isCategoryType(tipe)) {
      throw new AppError(400, 'Tipe transaksi harus pemasukan atau pengeluaran.');
    }
    if (!Number.isFinite(nominal) || nominal <= 0) {
      throw new AppError(400, 'Nominal harus lebih dari 0.');
    }

    const created = await db.mutate((data) => {
      const category = data.categories.find(
        (c) => c.category_id === categoryId && c.user_id === userId
      );
      if (!category) {
        throw new AppError(404, 'Kategori tidak ditemukan.');
      }
      if (category.tipe !== tipe) {
        throw new AppError(
          400,
          `Tipe transaksi harus sama dengan tipe kategori (${category.tipe}).`
        );
      }

      const now = new Date().toISOString();
      const row = {
        transaction_id: `tx_${crypto.randomUUID()}`,
        user_id: userId,
        category_id: categoryId,
        tanggal,
        tipe,
        nominal: Math.round(nominal),
        catatan,
        created_at: now,
        updated_at: now,
      };
      data.transactions.push(row);

      return {
        ...row,
        nama_kategori: category.nama_kategori,
        warna_kategori: category.warna,
        ikon_kategori: category.ikon,
      };
    });

    res.status(201).json({ transaction: created });
  } catch (err) {
    next(err);
  }
}

export async function updateTransaction(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const transactionId = req.params.id;
    const categoryId = String(req.body?.category_id ?? '').trim();
    const tanggal = String(req.body?.tanggal ?? '').trim();
    const tipe = req.body?.tipe;
    const nominal = Number(req.body?.nominal);
    const catatan = String(req.body?.catatan ?? '').trim();

    if (!categoryId) {
      throw new AppError(400, 'Kategori wajib dipilih.');
    }
    if (!isValidDate(tanggal)) {
      throw new AppError(400, 'Format tanggal harus YYYY-MM-DD.');
    }
    if (!isCategoryType(tipe)) {
      throw new AppError(400, 'Tipe transaksi harus pemasukan atau pengeluaran.');
    }
    if (!Number.isFinite(nominal) || nominal <= 0) {
      throw new AppError(400, 'Nominal harus lebih dari 0.');
    }

    const updated = await db.mutate((data) => {
      const target = data.transactions.find(
        (t) => t.transaction_id === transactionId && t.user_id === userId
      );
      if (!target) {
        throw new AppError(404, 'Transaksi tidak ditemukan.');
      }

      const category = data.categories.find(
        (c) => c.category_id === categoryId && c.user_id === userId
      );
      if (!category) {
        throw new AppError(404, 'Kategori tidak ditemukan.');
      }
      if (category.tipe !== tipe) {
        throw new AppError(
          400,
          `Tipe transaksi harus sama dengan tipe kategori (${category.tipe}).`
        );
      }

      target.category_id = categoryId;
      target.tanggal = tanggal;
      target.tipe = tipe;
      target.nominal = Math.round(nominal);
      target.catatan = catatan;
      target.updated_at = new Date().toISOString();

      return {
        ...target,
        nama_kategori: category.nama_kategori,
        warna_kategori: category.warna,
        ikon_kategori: category.ikon,
      };
    });

    res.json({ transaction: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteTransaction(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const transactionId = req.params.id;

    await db.mutate((data) => {
      const exists = data.transactions.some(
        (t) => t.transaction_id === transactionId && t.user_id === userId
      );
      if (!exists) {
        throw new AppError(404, 'Transaksi tidak ditemukan.');
      }
      data.transactions = data.transactions.filter(
        (t) => !(t.transaction_id === transactionId && t.user_id === userId)
      );
    });

    res.json({ message: 'Transaksi berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}
