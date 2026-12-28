import { Response } from 'express';
import { db } from '../config/spreadsheetDb';
import type { AuthRequest } from '../middleware/authMiddleware';
import { getBudgetStatus } from './budgetController';

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getWeekBucket(dateStr: string): string {
  // Simple readable week bucket within its month: e.g. "Mgg 1 (1-7)"
  const day = Number(dateStr.slice(8, 10));
  const ym = dateStr.slice(0, 7);
  if (day <= 7) return `${ym} Mgg 1`;
  if (day <= 14) return `${ym} Mgg 2`;
  if (day <= 21) return `${ym} Mgg 3`;
  if (day <= 28) return `${ym} Mgg 4`;
  return `${ym} Mgg 5`;
}

export function getDashboard(req: AuthRequest, res: Response): void {
  const userId = req.user!.user_id;
  const bulan = String(req.query.bulan ?? '').trim() || getCurrentMonth();
  const startDate = String(req.query.start_date ?? '').trim();
  const endDate = String(req.query.end_date ?? '').trim();
  const groupByRaw = String(req.query.group_by ?? 'harian').trim();
  const groupBy =
    groupByRaw === 'mingguan' || groupByRaw === 'bulanan' ? groupByRaw : 'harian';

  const usingCustomRange = Boolean(startDate || endDate);

  const data = db.read();
  const userCategories = new Map(
    data.categories.filter((c) => c.user_id === userId).map((c) => [c.category_id, c])
  );

  const userTransactions = data.transactions.filter((t) => t.user_id === userId);
  const filteredTransactions = userTransactions.filter((t) => {
    if (usingCustomRange) {
      if (startDate && t.tanggal < startDate) return false;
      if (endDate && t.tanggal > endDate) return false;
      return true;
    }
    return t.tanggal.startsWith(bulan);
  });

  // Summary KPIs
  let totalPemasukan = 0;
  let totalPengeluaran = 0;
  const expenseByCategoryMap = new Map<string, number>();

  for (const tx of filteredTransactions) {
    if (tx.tipe === 'pemasukan') {
      totalPemasukan += tx.nominal;
    } else {
      totalPengeluaran += tx.nominal;
      expenseByCategoryMap.set(
        tx.category_id,
        (expenseByCategoryMap.get(tx.category_id) ?? 0) + tx.nominal
      );
    }
  }

  // Cashflow grouping
  const cashflowMap = new Map<string, { label: string; pemasukan: number; pengeluaran: number }>();
  const sourceForCashflow =
    groupBy === 'bulanan' && !usingCustomRange ? userTransactions : filteredTransactions;

  for (const tx of sourceForCashflow) {
    let key = tx.tanggal;
    let label = tx.tanggal.slice(5); // MM-DD
    if (groupBy === 'mingguan') {
      key = getWeekBucket(tx.tanggal);
      label = usingCustomRange ? key : key.slice(8); // "Mgg 1"
    } else if (groupBy === 'bulanan') {
      key = tx.tanggal.slice(0, 7); // YYYY-MM
      label = key;
    }

    const bucket = cashflowMap.get(key) ?? { label, pemasukan: 0, pengeluaran: 0 };
    if (tx.tipe === 'pemasukan') bucket.pemasukan += tx.nominal;
    else bucket.pengeluaran += tx.nominal;
    cashflowMap.set(key, bucket);
  }

  const cashflow = Array.from(cashflowMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(groupBy === 'bulanan' && !usingCustomRange ? -12 : 0)
    .map(([key, val]) => ({ key, ...val }));

  // Expense breakdown by category
  const expenseByCategory = Array.from(expenseByCategoryMap.entries())
    .map(([categoryId, total]) => {
      const cat = userCategories.get(categoryId);
      return {
        category_id: categoryId,
        nama_kategori: cat?.nama_kategori ?? 'Lainnya',
        warna: cat?.warna ?? '#64748b',
        ikon: cat?.ikon ?? 'tag',
        total,
        persentase: totalPengeluaran > 0 ? Math.round((total / totalPengeluaran) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  // Budget summary for active month (use selected bulan or month of startDate or current month)
  const budgetMonth = usingCustomRange
    ? (startDate || endDate || getCurrentMonth()).slice(0, 7)
    : bulan;
  const spentForBudgetMonth = new Map<string, number>();
  for (const tx of userTransactions) {
    if (tx.tipe === 'pengeluaran' && tx.tanggal.startsWith(budgetMonth)) {
      spentForBudgetMonth.set(
        tx.category_id,
        (spentForBudgetMonth.get(tx.category_id) ?? 0) + tx.nominal
      );
    }
  }

  const budgetAlerts = data.budgets
    .filter((b) => b.user_id === userId && b.bulan_tahun === budgetMonth)
    .map((b) => {
      const cat = userCategories.get(b.category_id);
      const terpakai = spentForBudgetMonth.get(b.category_id) ?? 0;
      const persentase = b.batas_nominal > 0 ? Math.round((terpakai / b.batas_nominal) * 100) : 0;
      const status = getBudgetStatus(terpakai, b.batas_nominal, b.batas_peringatan_persen);
      return {
        budget_id: b.budget_id,
        category_id: b.category_id,
        nama_kategori: cat?.nama_kategori ?? 'Tidak diketahui',
        warna_kategori: cat?.warna ?? '#64748b',
        batas_nominal: b.batas_nominal,
        batas_peringatan_persen: b.batas_peringatan_persen,
        terpakai,
        persentase,
        status,
      };
    })
    .sort((a, b) => b.persentase - a.persentase);

  // Savings summary
  const savingsTargets = data.savings_targets
    .filter((t) => t.user_id === userId)
    .map((t) => {
      const totalSetor = data.savings_logs
        .filter((l) => l.target_id === t.target_id && l.user_id === userId)
        .reduce((sum, l) => sum + l.nominal_setor, 0);
      return {
        ...t,
        nominal_terkumpul: totalSetor,
        status: totalSetor >= t.target_nominal ? 'tercapai' : 'berjalan',
        persentase:
          t.target_nominal > 0
            ? Math.min(100, Math.round((totalSetor / t.target_nominal) * 100))
            : 0,
      };
    });

  const totalTabungan = savingsTargets.reduce((sum, t) => sum + t.nominal_terkumpul, 0);

  // Recent transactions (up to 6)
  const recentTransactions = [...filteredTransactions]
    .sort((a, b) => {
      if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
      return b.created_at.localeCompare(a.created_at);
    })
    .slice(0, 6)
    .map((tx) => {
      const cat = userCategories.get(tx.category_id);
      return {
        ...tx,
        nama_kategori: cat?.nama_kategori ?? 'Tidak diketahui',
        warna_kategori: cat?.warna ?? '#64748b',
        ikon_kategori: cat?.ikon ?? 'tag',
      };
    });

  res.json({
    filter: {
      bulan,
      start_date: startDate,
      end_date: endDate,
      group_by: groupBy,
      budget_month: budgetMonth,
    },
    summary: {
      total_pemasukan: totalPemasukan,
      total_pengeluaran: totalPengeluaran,
      saldo_bersih: totalPemasukan - totalPengeluaran,
      total_tabungan: totalTabungan,
      jumlah_transaksi: filteredTransactions.length,
    },
    cashflow,
    expense_by_category: expenseByCategory,
    budgets: budgetAlerts,
    savings_targets: savingsTargets.slice(0, 4),
    recent_transactions: recentTransactions,
  });
}
