import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Wallet, Mail, Lock, ArrowRight, ShieldCheck, BarChart3, PiggyBank } from 'lucide-react';
import { useAuth } from '../middleware/AuthContext';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke akun.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f4f7f6]">
      {/* Brand Side */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-600 text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 w-80 h-80 rounded-full bg-emerald-300/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center border border-white/20">
            <Wallet className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">BudgetIn</span>
        </div>

        <div className="relative space-y-6 max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Kelola arus kas, anggaran, dan tabungan dalam satu tempat.
          </h1>
          <p className="text-teal-50/90 text-base leading-relaxed">
            Catat pemasukan dan pengeluaran harian dengan cepat, pantau batas anggaran otomatis, dan capai target tabungan Anda lebih terarah.
          </p>
          <div className="grid grid-cols-1 gap-3 pt-2">
            {[
              { Icon: BarChart3, text: 'Grafik arus kas harian, mingguan & bulanan' },
              { Icon: ShieldCheck, text: 'Peringatan anggaran otomatis saat mendekati batas' },
              { Icon: PiggyBank, text: 'Target tabungan lengkap dengan riwayat setoran' },
            ].map(({ Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm"
              >
                <Icon className="w-5 h-5 text-emerald-200 shrink-0" />
                <span className="text-sm font-medium text-white/95">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-teal-100/70">
          BudgetIn • Data tersimpan rapi dalam format spreadsheet (.xlsx)
        </p>
      </div>

      {/* Form Side */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-200/40 p-8 sm:p-10">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold text-slate-900">
              Budget<span className="text-teal-600">In</span>
            </span>
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Selamat datang kembali
          </h2>
          <p className="text-sm text-slate-500 mt-1.5">
            Masuk dengan email dan password akun BudgetIn Anda.
          </p>

          {error && (
            <div className="mt-5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm shadow-teal-600/20 disabled:opacity-60 transition-all cursor-pointer"
            >
              <span>{submitting ? 'Memproses...' : 'Masuk'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Belum punya akun?{' '}
            <Link
              to="/register"
              className="font-semibold text-teal-600 hover:text-teal-700 hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
