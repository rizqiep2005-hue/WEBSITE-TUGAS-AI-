import crypto from 'crypto';
import { Response, NextFunction } from 'express';
import { db } from '../config/spreadsheetDb';
import type { CategoryType } from '../config/types';
import { AppError } from '../middleware/errorMiddleware';
import type { AuthRequest } from '../middleware/authMiddleware';

function isCategoryType(val: unknown): val is CategoryType {
  return val === 'pemasukan' || val === 'pengeluaran';
}

export function listCategories(req: AuthRequest, res: Response): void {
  const userId = req.user!.user_id;
  const tipeFilter = req.query.tipe;

  const categories = db
    .read()
    .categories.filter((c) => {
      if (c.user_id !== userId) return false;
      if (isCategoryType(tipeFilter) && c.tipe !== tipeFilter) return false;
      return true;
    })
    .sort((a, b) => a.nama_kategori.localeCompare(b.nama_kategori));

  res.json({ categories });
}

export async function createCategory(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const namaKategori = String(req.body?.nama_kategori ?? '').trim();
    const tipe = req.body?.tipe;
    const warna = String(req.body?.warna ?? '#0f766e').trim() || '#0f766e';
    const ikon = String(req.body?.ikon ?? 'tag').trim() || 'tag';

    if (!namaKategori) {
      throw new AppError(400, 'Nama kategori wajib diisi.');
    }
    if (!isCategoryType(tipe)) {
      throw new AppError(400, 'Tipe kategori harus pemasukan atau pengeluaran.');
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(warna)) {
      throw new AppError(400, 'Format warna harus hex 6 digit, contoh #0f766e.');
    }

    const created = await db.mutate((data) => {
      const duplicate = data.categories.find(
        (c) =>
          c.user_id === userId &&
          c.tipe === tipe &&
          c.nama_kategori.toLowerCase() === namaKategori.toLowerCase()
      );
      if (duplicate) {
        throw new AppError(409, `Kategori "${namaKategori}" sudah ada untuk tipe ${tipe}.`);
      }

      const row = {
        category_id: `cat_${crypto.randomUUID()}`,
        user_id: userId,
        nama_kategori: namaKategori,
        tipe,
        warna,
        ikon,
      };
      data.categories.push(row);
      return row;
    });

    res.status(201).json({ category: created });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const categoryId = req.params.id;
    const namaKategori = String(req.body?.nama_kategori ?? '').trim();
    const tipe = req.body?.tipe;
    const warna = String(req.body?.warna ?? '').trim();
    const ikon = String(req.body?.ikon ?? '').trim();

    if (!namaKategori) {
      throw new AppError(400, 'Nama kategori wajib diisi.');
    }
    if (tipe !== undefined && !isCategoryType(tipe)) {
      throw new AppError(400, 'Tipe kategori harus pemasukan atau pengeluaran.');
    }
    if (warna && !/^#[0-9a-fA-F]{6}$/.test(warna)) {
      throw new AppError(400, 'Format warna harus hex 6 digit, contoh #0f766e.');
    }

    const updated = await db.mutate((data) => {
      const target = data.categories.find(
        (c) => c.category_id === categoryId && c.user_id === userId
      );
      if (!target) {
        throw new AppError(404, 'Kategori tidak ditemukan.');
      }

      const nextTipe = tipe ?? target.tipe;

      // Prevent switching category type if already referenced by transactions or budgets
      if (nextTipe !== target.tipe) {
        const hasTx = data.transactions.some(
          (t) => t.user_id === userId && t.category_id === categoryId
        );
        const hasBudget = data.budgets.some(
          (b) => b.user_id === userId && b.category_id === categoryId
        );
        if (hasTx || hasBudget) {
          throw new AppError(
            409,
            'Tipe kategori tidak bisa diubah karena sudah digunakan pada transaksi atau budget.'
          );
        }
      }

      const duplicate = data.categories.find(
        (c) =>
          c.user_id === userId &&
          c.category_id !== categoryId &&
          c.tipe === nextTipe &&
          c.nama_kategori.toLowerCase() === namaKategori.toLowerCase()
      );
      if (duplicate) {
        throw new AppError(409, `Kategori "${namaKategori}" sudah ada.`);
      }

      target.nama_kategori = namaKategori;
      target.tipe = nextTipe;
      if (warna) target.warna = warna;
      if (ikon) target.ikon = ikon;
      return target;
    });

    res.json({ category: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const categoryId = req.params.id;

    await db.mutate((data) => {
      const exists = data.categories.some(
        (c) => c.category_id === categoryId && c.user_id === userId
      );
      if (!exists) {
        throw new AppError(404, 'Kategori tidak ditemukan.');
      }

      const usedInTx = data.transactions.some(
        (t) => t.user_id === userId && t.category_id === categoryId
      );
      if (usedInTx) {
        throw new AppError(
          409,
          'Kategori tidak dapat dihapus karena masih digunakan oleh transaksi.'
        );
      }

      const usedInBudget = data.budgets.some(
        (b) => b.user_id === userId && b.category_id === categoryId
      );
      if (usedInBudget) {
        throw new AppError(
          409,
          'Kategori tidak dapat dihapus karena masih digunakan oleh budget.'
        );
      }

      data.categories = data.categories.filter(
        (c) => !(c.category_id === categoryId && c.user_id === userId)
      );
    });

    res.json({ message: 'Kategori berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}
