import { google } from 'googleapis';
import { env } from './env';
import type { DatabaseSchema, SheetName } from './types';

const auth = new google.auth.JWT({
  email: env.googleClientEmail,
  key: env.googlePrivateKey,
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});
const sheets = google.sheets({ version: 'v4', auth });

type ColumnDef = { key: string; header: string; width: number; isNumber?: boolean };

const SHEET_COLUMNS: Record<SheetName, ColumnDef[]> = {
  users: [
    { key: 'user_id', header: 'user_id', width: 26 },
    { key: 'nama', header: 'nama', width: 24 },
    { key: 'email', header: 'email', width: 28 },
    { key: 'password_hash', header: 'password_hash', width: 42 },
    { key: 'salt', header: 'salt', width: 34 },
    { key: 'created_at', header: 'created_at', width: 26 },
  ],
  sessions: [
    { key: 'session_id', header: 'session_id', width: 40 },
    { key: 'user_id', header: 'user_id', width: 26 },
    { key: 'created_at', header: 'created_at', width: 26 },
    { key: 'expires_at', header: 'expires_at', width: 26 },
  ],
  categories: [
    { key: 'category_id', header: 'category_id', width: 26 },
    { key: 'user_id', header: 'user_id', width: 26 },
    { key: 'nama_kategori', header: 'nama_kategori', width: 22 },
    { key: 'tipe', header: 'tipe', width: 15 },
    { key: 'warna', header: 'warna', width: 12 },
    { key: 'ikon', header: 'ikon', width: 18 },
  ],
  transactions: [
    { key: 'transaction_id', header: 'transaction_id', width: 26 },
    { key: 'user_id', header: 'user_id', width: 26 },
    { key: 'category_id', header: 'category_id', width: 26 },
    { key: 'tanggal', header: 'tanggal', width: 14 },
    { key: 'tipe', header: 'tipe', width: 15 },
    { key: 'nominal', header: 'nominal', width: 16, isNumber: true },
    { key: 'catatan', header: 'catatan', width: 32 },
    { key: 'created_at', header: 'created_at', width: 26 },
    { key: 'updated_at', header: 'updated_at', width: 26 },
  ],
  budgets: [
    { key: 'budget_id', header: 'budget_id', width: 26 },
    { key: 'user_id', header: 'user_id', width: 26 },
    { key: 'category_id', header: 'category_id', width: 26 },
    { key: 'bulan_tahun', header: 'bulan_tahun', width: 14 },
    { key: 'batas_nominal', header: 'batas_nominal', width: 16, isNumber: true },
    { key: 'batas_peringatan_persen', header: 'batas_peringatan_persen', width: 24, isNumber: true },
  ],
  savings_targets: [
    { key: 'target_id', header: 'target_id', width: 26 },
    { key: 'user_id', header: 'user_id', width: 26 },
    { key: 'nama_target', header: 'nama_target', width: 26 },
    { key: 'target_nominal', header: 'target_nominal', width: 18, isNumber: true },
    { key: 'nominal_terkumpul', header: 'nominal_terkumpul', width: 18, isNumber: true },
    { key: 'deadline', header: 'deadline', width: 14 },
    { key: 'status', header: 'status', width: 14 },
  ],
  savings_logs: [
    { key: 'log_id', header: 'log_id', width: 26 },
    { key: 'user_id', header: 'user_id', width: 26 },
    { key: 'target_id', header: 'target_id', width: 26 },
    { key: 'tanggal', header: 'tanggal', width: 14 },
    { key: 'nominal_setor', header: 'nominal_setor', width: 16, isNumber: true },
    { key: 'catatan', header: 'catatan', width: 32 },
  ],
};

const SHEET_NAMES = Object.keys(SHEET_COLUMNS) as SheetName[];

function emptySchema(): DatabaseSchema {
  return {
    users: [],
    sessions: [],
    categories: [],
    transactions: [],
    budgets: [],
    savings_targets: [],
    savings_logs: [],
  };
}

function normalizeCellValue(val: unknown, isNumber?: boolean): string | number {
  if (val === null || val === undefined) {
    return isNumber ? 0 : '';
  }
  if (typeof val === 'object') {
    if (val instanceof Date) {
      return val.toISOString();
    }
    const obj = val as Record<string, unknown>;
    if ('result' in obj && obj.result !== undefined) {
      return normalizeCellValue(obj.result, isNumber);
    }
    if ('text' in obj && obj.text !== undefined) {
      return normalizeCellValue(obj.text, isNumber);
    }
  }
  if (isNumber) {
    const num = Number(val);
    return Number.isFinite(num) ? num : 0;
  }
  return String(val);
}

class SpreadsheetDatabase {
  private cache: DatabaseSchema | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  async init(): Promise<void> {
    this.cache = await this.loadFromSheets();
  }

  private async loadFromSheets(): Promise<DatabaseSchema> {
    const res = await sheets.spreadsheets.values.batchGet({
      spreadsheetId: env.googleSheetId,
      ranges: SHEET_NAMES,
      valueRenderOption: 'UNFORMATTED_VALUE',
    });
    const data = emptySchema();

    SHEET_NAMES.forEach((name, i) => {
      const [header = [], ...rows] = res.data.valueRanges?.[i]?.values ?? [];
      (data[name] as unknown[]) = rows
        .filter((row) => row.some((v) => v !== ''))
        .map((row) =>
          Object.fromEntries(
            SHEET_COLUMNS[name].map((col) => [
              col.key,
              normalizeCellValue(row[header.indexOf(col.key)], col.isNumber),
            ])
          )
        );
    });
    return data;
  }

  private async persist(data: DatabaseSchema): Promise<void> {
    const tables = SHEET_NAMES.map((name) => {
      const columns = SHEET_COLUMNS[name];
      const records = data[name] as unknown as Record<string, string | number>[];
      return {
        name,
        values: [
          columns.map((c) => c.header),
          ...records.map((r) => columns.map((c) => normalizeCellValue(r[c.key], c.isNumber))),
        ],
      };
    });

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: env.googleSheetId,
      requestBody: {
        valueInputOption: 'RAW',
        data: tables.map((t) => ({ range: `${t.name}!A1`, values: t.values })),
      },
    });

    // hapus sisa baris lama (misalnya setelah ada data dihapus)
    await sheets.spreadsheets.values.batchClear({
      spreadsheetId: env.googleSheetId,
      requestBody: { ranges: tables.map((t) => `${t.name}!A${t.values.length + 1}:Z`) },
    });
  }

  private ensureCache(): DatabaseSchema {
    if (!this.cache) {
      throw new Error('Spreadsheet database has not been initialized.');
    }
    return this.cache;
  }

  read(): DatabaseSchema {
    return this.ensureCache();
  }

  private enqueue<T>(run: () => Promise<T>): Promise<T> {
    const next = this.queue.then(run, run);
    this.queue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  refresh(): Promise<void> {
    return this.enqueue(() => this.init());
  }

  mutate<T>(fn: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
    return this.enqueue(async () => {
      await this.init(); // ambil data terbaru dulu
      const db = this.ensureCache();
      const result = await fn(db);
      await this.persist(db);
      return result;
    });
  }

  getFilePath(): string {
    return `https://docs.google.com/spreadsheets/d/${env.googleSheetId}`;
  }
}

export const db = new SpreadsheetDatabase();