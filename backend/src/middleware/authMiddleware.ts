import { Request, Response, NextFunction } from 'express';
import { db } from '../config/spreadsheetDb';
import type { PublicUser } from '../config/types';

export interface AuthRequest extends Request {
  user?: PublicUser;
  sessionId?: string;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Sesi tidak ditemukan. Silakan login kembali.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ message: 'Token tidak valid.' });
    return;
  }

  const data = db.read();
  const session = data.sessions.find((s) => s.session_id === token);
  if (!session) {
    res.status(401).json({ message: 'Sesi tidak valid atau sudah berakhir.' });
    return;
  }

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    // Clean up expired session asynchronously
    void db.mutate((draft) => {
      draft.sessions = draft.sessions.filter((s) => s.session_id !== token);
    });
    res.status(401).json({ message: 'Sesi telah kedaluwarsa. Silakan login kembali.' });
    return;
  }

  const user = data.users.find((u) => u.user_id === session.user_id);
  if (!user) {
    res.status(401).json({ message: 'Akun tidak ditemukan.' });
    return;
  }

  req.user = {
    user_id: user.user_id,
    nama: user.nama,
    email: user.email,
    created_at: user.created_at,
  };
  req.sessionId = session.session_id;
  next();
}
