import crypto from 'crypto';
import { Response, NextFunction } from 'express';
import { db } from '../config/spreadsheetDb';
import type { DatabaseSchema } from '../config/types';
import { AppError } from '../middleware/errorMiddleware';
import type { AuthRequest } from '../middleware/authMiddleware';

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function recalculateTarget(data: DatabaseSchema, targetId: string): void {
  const target = data.savings_targets.find((t) => t.target_id === targetId);
  if (!target) return;

  const total = data.savings_logs
    .filter((l) => l.target_id === targetId && l.user_id === target.user_id)
    .reduce((sum, l) => sum + l.nominal_setor, 0);

  target.nominal_terkumpul = Math.round(total);
  target.status = target.nominal_terkumpul >= target.target_nominal ? 'tercapai' : 'berjalan';
}

export function listSavingsTargets(req: AuthRequest, res: Response): void {
  const userId = req.user!.user_id;
  const data = db.read();

  const targets = data.savings_targets
    .filter((t) => t.user_id === userId)
    .map((t) => {
      const logs = data.savings_logs
        .filter((l) => l.target_id === t.target_id && l.user_id === userId)
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

      const totalTerkumpul = logs.reduce((sum, l) => sum + l.nominal_setor, 0);
      const persentase =
        t.target_nominal > 0 ? Math.min(100, Math.round((totalTerkumpul / t.target_nominal) * 100)) : 0;

      return {
        ...t,
        nominal_terkumpul: totalTerkumpul,
        status: totalTerkumpul >= t.target_nominal ? 'tercapai' : 'berjalan',
        persentase,
        sisa_target: Math.max(0, t.target_nominal - totalTerkumpul),
        logs,
      };
    });

  const totalTerkumpulAll = targets.reduce((sum, t) => sum + t.nominal_terkumpul, 0);
  const totalTargetAll = targets.reduce((sum, t) => sum + t.target_nominal, 0);

  res.json({
    targets,
    summary: {
      total_terkumpul: totalTerkumpulAll,
      total_target: totalTargetAll,
      jumlah_target: targets.length,
      jumlah_tercapai: targets.filter((t) => t.status === 'tercapai').length,
    },
  });
}

export async function createSavingsTarget(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const namaTarget = String(req.body?.nama_target ?? '').trim();
    const targetNominal = Number(req.body?.target_nominal);
    const deadline = String(req.body?.deadline ?? '').trim();

    if (!namaTarget) {
      throw new AppError(400, 'Nama target wajib diisi.');
    }
    if (!Number.isFinite(targetNominal) || targetNominal <= 0) {
      throw new AppError(400, 'Target nominal harus lebih dari 0.');
    }
    if (deadline && !isValidDate(deadline)) {
      throw new AppError(400, 'Format deadline harus YYYY-MM-DD.');
    }

    const created = await db.mutate((data) => {
      const row = {
        target_id: `sav_${crypto.randomUUID()}`,
        user_id: userId,
        nama_target: namaTarget,
        target_nominal: Math.round(targetNominal),
        nominal_terkumpul: 0,
        deadline,
        status: 'berjalan' as const,
      };
      data.savings_targets.push(row);
      return { ...row, persentase: 0, sisa_target: row.target_nominal, logs: [] };
    });

    res.status(201).json({ target: created });
  } catch (err) {
    next(err);
  }
}

export async function updateSavingsTarget(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const targetId = req.params.id;
    const namaTarget = String(req.body?.nama_target ?? '').trim();
    const targetNominal = Number(req.body?.target_nominal);
    const deadline = String(req.body?.deadline ?? '').trim();

    if (!namaTarget) {
      throw new AppError(400, 'Nama target wajib diisi.');
    }
    if (!Number.isFinite(targetNominal) || targetNominal <= 0) {
      throw new AppError(400, 'Target nominal harus lebih dari 0.');
    }
    if (deadline && !isValidDate(deadline)) {
      throw new AppError(400, 'Format deadline harus YYYY-MM-DD.');
    }

    const updated = await db.mutate((data) => {
      const target = data.savings_targets.find(
        (t) => t.target_id === targetId && t.user_id === userId
      );
      if (!target) {
        throw new AppError(404, 'Target tabungan tidak ditemukan.');
      }

      target.nama_target = namaTarget;
      target.target_nominal = Math.round(targetNominal);
      target.deadline = deadline;
      recalculateTarget(data, targetId);
      return target;
    });

    res.json({ target: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteSavingsTarget(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const targetId = req.params.id;

    await db.mutate((data) => {
      const exists = data.savings_targets.some(
        (t) => t.target_id === targetId && t.user_id === userId
      );
      if (!exists) {
        throw new AppError(404, 'Target tabungan tidak ditemukan.');
      }

      data.savings_targets = data.savings_targets.filter(
        (t) => !(t.target_id === targetId && t.user_id === userId)
      );
      data.savings_logs = data.savings_logs.filter(
        (l) => !(l.target_id === targetId && l.user_id === userId)
      );
    });

    res.json({ message: 'Target tabungan berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}

export async function addSavingsLog(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const targetId = req.params.id;
    const tanggal = String(req.body?.tanggal ?? '').trim();
    const nominalSetor = Number(req.body?.nominal_setor);
    const catatan = String(req.body?.catatan ?? '').trim();

    if (!isValidDate(tanggal)) {
      throw new AppError(400, 'Format tanggal harus YYYY-MM-DD.');
    }
    if (!Number.isFinite(nominalSetor) || nominalSetor <= 0) {
      throw new AppError(400, 'Nominal setoran harus lebih dari 0.');
    }

    const result = await db.mutate((data) => {
      const target = data.savings_targets.find(
        (t) => t.target_id === targetId && t.user_id === userId
      );
      if (!target) {
        throw new AppError(404, 'Target tabungan tidak ditemukan.');
      }

      const log = {
        log_id: `log_${crypto.randomUUID()}`,
        user_id: userId,
        target_id: targetId,
        tanggal,
        nominal_setor: Math.round(nominalSetor),
        catatan,
      };
      data.savings_logs.push(log);
      recalculateTarget(data, targetId);

      return { log, target };
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function deleteSavingsLog(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.user_id;
    const logId = req.params.logId;

    const updatedTarget = await db.mutate((data) => {
      const log = data.savings_logs.find((l) => l.log_id === logId && l.user_id === userId);
      if (!log) {
        throw new AppError(404, 'Riwayat setoran tidak ditemukan.');
      }

      const targetId = log.target_id;
      data.savings_logs = data.savings_logs.filter(
        (l) => !(l.log_id === logId && l.user_id === userId)
      );
      recalculateTarget(data, targetId);

      return data.savings_targets.find((t) => t.target_id === targetId) ?? null;
    });

    res.json({ message: 'Riwayat setoran berhasil dihapus.', target: updatedTarget });
  } catch (err) {
    next(err);
  }
}
