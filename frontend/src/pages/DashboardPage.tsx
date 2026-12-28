import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { getDashboardApi } from '../controllers/dashboardController';
import { CategoryIcon } from '../component/CategoryIcon';
import {
  formatDateID,
  formatMonthID,
  formatRupiah,
  formatShortRupiah,
  getCurrentMonthISO,
} from '../component/Format';
import { useAuth } from '../middleware/AuthContext';
import type { DashboardData } from '../types';

export function DashboardPage() {
  const { user } = useAuth();
  const [filterMode, setFilterMode] = useState<'month' | 'range'>('month');
  const [bulan, setBulan] = useState(getCurrentMonthISO());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [groupBy, setGroupBy] = useState<'harian' | 'mingguan' | 'bulanan'>('harian');

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDashboardApi({
        bulan: filterMode === 'month' ? bulan : undefined,
        start_date: filterMode === 'range' ? startDate : undefined,
        end_date: filterMode === 'range' ? endDate : undefined,
        group_by: groupBy,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard.');
    } finally {
      setLoading(false);
    }
  }, [filterMode, bulan, startDate, endDate, groupBy]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const summary = data?.summary ?? {
    total_pemasukan: 0,
    total_pengeluaran: 0,
    saldo_bersih: 0,
    total_tabungan: 0,
    jumlah_transaksi: 0,
  };

  const kpiCards = [
    {
      label: 'Total Pemasukan',
      value: summary.total_pemasukan,
      icon: TrendingUp,
      iconBg: 'bg-emerald-50 text-emerald-600',
      valueColor: 'text-emerald-700',
    },
    {
      label: 'Total Pengeluaran',
      value: summary.total_pengeluaran,
      icon: TrendingDown,
      iconBg: 'bg-rose-50 text-rose-600',
      valueColor: 'text-rose-700',
    },
    {
      label: 'Saldo Bersih',
      value: summary.saldo_bersih,
      icon: Wallet,
      iconBg: 'bg-teal-50 text-teal-600',
      valueColor: summary.saldo_bersih >= 0 ? 'text-slate-900' : 'text-rose-600',
    },
    {
      label: 'Total Tabungan',
      value: summary.total_tabungan,
      icon: PiggyBank,
      iconBg: 'bg-cyan-50 text-cyan-600',
      valueColor: 'text-cyan-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Time Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Halo, {user?.nama?.split(' ')[0] || 'Pengguna'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ringkasan keuangan Anda{' '}
            {filterMode === 'month' ? `bulan ${formatMonthID(bulan)}` : 'pada rentang tanggal terpilih'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200/80">
            <button
              type="button"
              onClick={() => setFilterMode('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filterMode === 'month' ? 'bg-teal-50 text-teal-700' : 'text-slate-500'
              }`}
            >
              Per Bulan
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('range')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filterMode === 'range' ? 'bg-teal-50 text-teal-700' : 'text-slate-500'
              }`}
            >
              Custom
            </button>
          </div>

          {filterMode === 'month' ? (
            <input
              type="month"
              value={bulan}
              onChange={(e) => setBulan(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          ) : (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
              <span className="text-slate-400 text-xs">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map(({ label, value, icon: Icon, iconBg, valueColor }) => (
          <div
            key={label}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-start justify-between gap-3"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {label}
              </p>
              <p className={`text-xl font-extrabold tabular-nums mt-2 ${valueColor}`}>
                {loading ? '...' : formatRupiah(value)}
              </p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Cashflow Bar Chart */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Grafik Arus Kas</h2>
              <p className="text-xs text-slate-500">
                Perbandingan pemasukan dan pengeluaran ({groupBy})
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100">
              {(['harian', 'mingguan', 'bulanan'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupBy(g)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                    groupBy === g ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {!data || data.cashflow.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              Belum ada data arus kas pada periode ini.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.cashflow} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => formatShortRupiah(Number(v))}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      formatRupiah(value),
                      name === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran',
                    ]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="pemasukan" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="pengeluaran" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Expense by Category Donut */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col">
          <h2 className="text-base font-bold text-slate-900">Pengeluaran per Kategori</h2>
          <p className="text-xs text-slate-500 mb-4">Proporsi kategori terbesar</p>

          {!data || data.expense_by_category.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400 py-10">
              Belum ada pengeluaran.
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expense_by_category}
                      dataKey="total"
                      nameKey="nama_kategori"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {data.expense_by_category.map((entry) => (
                        <Cell key={entry.category_id} fill={entry.warna} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatRupiah(value)}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-3 max-h-36 overflow-y-auto pr-1">
                {data.expense_by_category.slice(0, 5).map((slice) => (
                  <div key={slice.category_id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.warna }}
                      />
                      <span className="font-medium text-slate-700 truncate">
                        {slice.nama_kategori}
                      </span>
                    </div>
                    <span className="font-bold text-slate-900 tabular-nums ml-2">
                      {slice.persentase}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Budget & Recent Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Budget & Savings Snapshot */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Status Anggaran</h2>
                <p className="text-xs text-slate-500">
                  Bulan {formatMonthID(data?.filter.budget_month || bulan)}
                </p>
              </div>
              <Link
                to="/budgets"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1"
              >
                Lihat Semua <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!data || data.budgets.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                Belum ada budget diatur untuk bulan ini.
              </p>
            ) : (
              <div className="space-y-4">
                {data.budgets.slice(0, 4).map((b) => (
                  <div key={b.budget_id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                        {b.nama_kategori}
                        {b.status !== 'aman' && (
                          <AlertTriangle
                            className={`w-3.5 h-3.5 ${
                              b.status === 'over_budget' ? 'text-rose-500' : 'text-amber-500'
                            }`}
                          />
                        )}
                      </span>
                      <span className="text-xs font-semibold text-slate-600 tabular-nums">
                        {formatRupiah(b.terpakai)} / {formatRupiah(b.batas_nominal)} ({b.persentase}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          b.status === 'over_budget'
                            ? 'bg-rose-500'
                            : b.status === 'peringatan'
                              ? 'bg-amber-500'
                              : 'bg-teal-600'
                        }`}
                        style={{ width: `${Math.min(100, b.persentase)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Target Tabungan</h2>
              <Link
                to="/savings"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1"
              >
                Kelola <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {!data || data.savings_targets.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">
                Belum ada target tabungan.
              </p>
            ) : (
              <div className="space-y-3.5">
                {data.savings_targets.map((t) => (
                  <div key={t.target_id} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-slate-800">{t.nama_target}</span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {t.persentase}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          t.status === 'tercapai' ? 'bg-emerald-500' : 'bg-cyan-600'
                        }`}
                        style={{ width: `${t.persentase}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Transaksi Terbaru</h2>
              <p className="text-xs text-slate-500">
                {summary.jumlah_transaksi} transaksi pada periode ini
              </p>
            </div>
            <Link
              to="/transactions"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1"
            >
              Semua Transaksi <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!data || data.recent_transactions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-slate-500">Belum ada transaksi tercatat.</p>
              <Link
                to="/transactions"
                className="mt-3 px-4 py-2 rounded-xl bg-teal-50 text-teal-700 text-xs font-bold hover:bg-teal-100"
              >
                Catat Transaksi Pertama
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recent_transactions.map((tx) => (
                <div key={tx.transaction_id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: tx.warna_kategori || '#64748b' }}
                    >
                      <CategoryIcon name={tx.ikon_kategori} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {tx.nama_kategori}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {formatDateID(tx.tanggal)}
                        {tx.catatan ? ` • ${tx.catatan}` : ''}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums shrink-0 ${
                      tx.tipe === 'pemasukan' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {tx.tipe === 'pemasukan' ? '+' : '-'}
                    {formatRupiah(tx.nominal)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
