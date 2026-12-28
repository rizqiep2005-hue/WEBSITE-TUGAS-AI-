import crypto from 'crypto';
import { Response, NextFunction } from 'express';
import { db } from '../config/spreadsheetDb';
import { env } from '../config/env';
import type { CategoryRow, PublicUser } from '../config/types';
import { AppError } from '../middleware/errorMiddleware';
import type { AuthRequest } from '../middleware/authMiddleware';

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const computed = hashPassword(password, salt);
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function toPublicUser(user: {
  user_id: string;
  nama: string;
  email: string;
  created_at: string;
}): PublicUser {
  return {
    user_id: user.user_id,
    nama: user.nama,
    email: user.email,
    created_at: user.created_at,
  };
}

function buildDefaultCategories(userId: string): CategoryRow[] {
  const presets: Array<{
    nama_kategori: string;
    tipe: 'pemasukan' | 'pengeluaran';
    warna: string;
    ikon: string;
  }> = [
    { nama_kategori: 'Makan & Minum', tipe: 'pengeluaran', warna: '#ef4444', ikon: 'utensils' },
    { nama_kategori: 'Transportasi', tipe: 'pengeluaran', warna: '#f59e0b', ikon: 'car' },
    { nama_kategori: 'Belanja', tipe: 'pengeluaran', warna: '#8b5cf6', ikon: 'shopping-bag' },
    { nama_kategori: 'Tagihan & Utilitas', tipe: 'pengeluaran', warna: '#3b82f6', ikon: 'receipt' },
    { nama_kategori: 'Hiburan', tipe: 'pengeluaran', warna: '#ec4899', ikon: 'gamepad-2' },
    { nama_kategori: 'Kesehatan', tipe: 'pengeluaran', warna: '#14b8a6', ikon: 'heart-pulse' },
    { nama_kategori: 'Gaji', tipe: 'pemasukan', warna: '#10b981', ikon: 'briefcase' },
    { nama_kategori: 'Freelance', tipe: 'pemasukan', warna: '#06b6d4', ikon: 'laptop' },
    { nama_kategori: 'Bonus', tipe: 'pemasukan', warna: '#84cc16', ikon: 'gift' },
    { nama_kategori: 'Lainnya', tipe: 'pemasukan', warna: '#64748b', ikon: 'wallet' },
  ];

  return presets.map((item) => ({
    category_id: `cat_${crypto.randomUUID()}`,
    user_id: userId,
    nama_kategori: item.nama_kategori,
    tipe: item.tipe,
    warna: item.warna,
    ikon: item.ikon,
  }));
}

function createSessionExpiry(): string {
  return new Date(Date.now() + env.sessionDays * 24 * 60 * 60 * 1000).toISOString();
}

export async function register(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const nama = String(req.body?.nama ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!nama || nama.length < 2) {
      throw new AppError(400, 'Nama wajib diisi (minimal 2 karakter).');
    }
    if (!isValidEmail(email)) {
      throw new AppError(400, 'Format email tidak valid.');
    }
    if (password.length < 6) {
      throw new AppError(400, 'Password minimal 6 karakter.');
    }

    const result = await db.mutate((data) => {
      const existing = data.users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        throw new AppError(409, 'Email sudah terdaftar. Silakan gunakan email lain.');
      }

      const now = new Date().toISOString();
      const userId = `usr_${crypto.randomUUID()}`;
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPassword(password, salt);

      const newUser = {
        user_id: userId,
        nama,
        email,
        password_hash: passwordHash,
        salt,
        created_at: now,
      };
      data.users.push(newUser);

      // Seed default categories so new users can start tracking right away
      const defaults = buildDefaultCategories(userId);
      data.categories.push(...defaults);

      const sessionId = crypto.randomBytes(32).toString('hex');
      data.sessions.push({
        session_id: sessionId,
        user_id: userId,
        created_at: now,
        expires_at: createSessionExpiry(),
      });

      return { token: sessionId, user: toPublicUser(newUser) };
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      throw new AppError(400, 'Email dan password wajib diisi.');
    }

    const snapshot = db.read();
    const user = snapshot.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
      throw new AppError(401, 'Email atau password salah.');
    }

    const result = await db.mutate((data) => {
      const nowMs = Date.now();
      data.sessions = data.sessions.filter((s) => new Date(s.expires_at).getTime() > nowMs);

      const sessionId = crypto.randomBytes(32).toString('hex');
      data.sessions.push({
        session_id: sessionId,
        user_id: user.user_id,
        created_at: new Date().toISOString(),
        expires_at: createSessionExpiry(),
      });

      return { token: sessionId, user: toPublicUser(user) };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function logout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const sessionId = req.sessionId;
    if (sessionId) {
      await db.mutate((data) => {
        data.sessions = data.sessions.filter((s) => s.session_id !== sessionId);
      });
    }
    res.json({ message: 'Berhasil keluar.' });
  } catch (err) {
    next(err);
  }
}

export function getMe(req: AuthRequest, res: Response): void {
  res.json({ user: req.user });
}

export async function updateProfile(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const nama = String(req.body?.nama ?? '').trim();

    if (!nama || nama.length < 2) {
      throw new AppError(400, 'Nama wajib diisi (minimal 2 karakter).');
    }

    const updatedUser = await db.mutate((data) => {
      const target = data.users.find((u) => u.user_id === userId);
      if (!target) {
        throw new AppError(404, 'Akun tidak ditemukan.');
      }
      target.nama = nama;
      return toPublicUser(target);
    });

    res.json({ message: 'Profil berhasil diperbarui.', user: updatedUser });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const oldPassword = String(req.body?.old_password ?? '');
    const newPassword = String(req.body?.new_password ?? '');

    if (!oldPassword || !newPassword) {
      throw new AppError(400, 'Password lama dan password baru wajib diisi.');
    }
    if (newPassword.length < 6) {
      throw new AppError(400, 'Password baru minimal 6 karakter.');
    }

    await db.mutate((data) => {
      const target = data.users.find((u) => u.user_id === userId);
      if (!target) {
        throw new AppError(404, 'Akun tidak ditemukan.');
      }
      if (!verifyPassword(oldPassword, target.salt, target.password_hash)) {
        throw new AppError(400, 'Password lama tidak sesuai.');
      }
      const newSalt = crypto.randomBytes(16).toString('hex');
      target.salt = newSalt;
      target.password_hash = hashPassword(newPassword, newSalt);
    });

    res.json({ message: 'Password berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
}
