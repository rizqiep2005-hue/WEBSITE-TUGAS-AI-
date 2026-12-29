# BudgetIn

Aplikasi web tracking keuangan pribadi vibe coding (**BudgetIn**) dengan database **Google Api**, sesuai spesifikasi di `AGENT.MD` dan `PRD.MD` menggunakan Antigravity dengan model Helium dan deployment menggunakn Vercel

## Fitur Utama
- **Autentikasi & Profil**: Register, Login, Logout, Edit Nama Profil, dan Ganti Password (hash menggunakan `crypto.scrypt` + per-user random `salt`, session tersimpan di sheet `sessions` berlaku 7 hari).
- **Kategori**: Tambah, edit, dan hapus kategori `pemasukan`/`pengeluaran` lengkap dengan pilihan warna & ikon. Kategori dasar otomatis dibuat saat pengguna baru mendaftar.
- **Transaksi**: CRUD pemasukan & pengeluaran (tanggal, tipe, kategori, nominal, catatan) dengan validasi tipe transaksi harus sama dengan tipe kategori. Dilengkapi filter per bulan / rentang tanggal, tipe, kategori, dan pencarian.
- **Anggaran (Budgeting)**: Batas nominal per kategori pengeluaran per bulan (`YYYY-MM`) dengan ambang peringatan fleksibel (default `80%` → kuning peringatan, `100%` → merah over-budget).
- **Target Tabungan**: Kelola target tabungan + riwayat setoran (`savings_logs`). Saldo `nominal_terkumpul` dan `status` (`berjalan`/`tercapai`) dihitung otomatis dari riwayat setoran.
- **Dashboard**: KPI ringkasan (Pemasukan, Pengeluaran, Saldo Bersih, Total Tabungan), grafik arus kas (`Harian` / `Mingguan` / `Bulanan`), grafik pengeluaran per kategori, status anggaran, target tabungan, transaksi terbaru, serta filter per bulan atau rentang tanggal custom.

## Struktur Folder
- `frontend/`: React.js + TypeScript + Tailwind CSS (`src/component`, `src/pages`, `src/routes`, `src/middleware`, `src/controllers`, `src/app.tsx`, `src/index.css`, `src/main.tsx`)
- `backend/`: Node.js + Express.js + TypeScript (`src/config`, `src/controllers`, `src/routes`, `src/middleware`, `src/app.ts`)

## Database Spreadsheet (`google sheet`)
Database menggunakan google sheet API


Sheet/tab yang dibuat otomatis sesuai ERD:
1. `users`
2. `sessions`
3. `categories`
4. `transactions`
5. `budgets`
6. `savings_targets`
7. `savings_logs`

## Menjalankan Aplikasi

1. **Jalankan Backend** (port `5000`):
   ```bash
   cd backend
   npm run dev
   ```
2. **Jalankan Frontend** (port `5173`, proxy `/api` → `http://localhost:5000`):
   ```bash
   cd frontend
   npm run dev
   ```
3. Buka browser ke `http://localhost:5173`.
