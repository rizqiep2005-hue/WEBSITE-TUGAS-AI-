import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { env } from './env';
import type { DatabaseSchema, SheetName } from './types';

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
  private readonly filePath: string;
  private cache: DatabaseSchema | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async init(): Promise<void> {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (!fs.existsSync(this.filePath)) {
      this.cache = emptySchema();
      await this.persist(this.cache);
      return;
    }

    this.cache = await this.loadFromDisk();
    // Ensure any missing sheet is saved back cleanly
    await this.persist(this.cache);
  }

  private async loadFromDisk(): Promise<DatabaseSchema> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(this.filePath);

    const data = emptySchema();

    for (const sheetName of SHEET_NAMES) {
      const sheet = workbook.getWorksheet(sheetName);
      if (!sheet) continue;

      const columns = SHEET_COLUMNS[sheetName];
      const headerRow = sheet.getRow(1);
      const headerIndex = new Map<string, number>();

      headerRow.eachCell((cell, colNum) => {
        const key = String(cell.value ?? '').trim();
        if (key) headerIndex.set(key, colNum);
      });

      const rows: Record<string, string | number>[] = [];

      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;

        const record: Record<string, string | number> = {};
        let hasContent = false;

        for (const col of columns) {
          const colNum = headerIndex.get(col.key);
          const rawVal = colNum ? row.getCell(colNum).value : undefined;
          const val = normalizeCellValue(rawVal, col.isNumber);
          record[col.key] = val;
          if (rawVal !== null && rawVal !== undefined && String(rawVal) !== '') {
            hasContent = true;
          }
        }

        if (hasContent) {
          rows.push(record);
        }
      });

      (data[sheetName] as unknown[]) = rows;
    }

    return data;
  }

  private async persist(data: DatabaseSchema): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'BudgetIn';
    workbook.created = new Date();
    workbook.modified = new Date();

    for (const sheetName of SHEET_NAMES) {
      const sheet = workbook.addWorksheet(sheetName);
      const columns = SHEET_COLUMNS[sheetName];

      sheet.columns = columns.map((c) => ({
        header: c.header,
        key: c.key,
        width: c.width,
      }));

      // Style header row cleanly for readability when opened in Excel / Google Sheets
      const headerRow = sheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0F766E' },
      };
      headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
      headerRow.height = 24;

      const records = data[sheetName] as unknown as Record<string, string | number>[];
      for (const record of records) {
        const cleanRow: Record<string, string | number> = {};
        for (const col of columns) {
          cleanRow[col.key] = normalizeCellValue(record[col.key], col.isNumber);
        }
        sheet.addRow(cleanRow);
      }

      sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    const tempPath = `${this.filePath}.tmp`;
    await workbook.xlsx.writeFile(tempPath);
    fs.renameSync(tempPath, this.filePath);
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

  async mutate<T>(fn: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
    const run = async (): Promise<T> => {
      const db = this.ensureCache();
      const result = await fn(db);
      await this.persist(db);
      return result;
    };

    const next = this.queue.then(run, run);
    this.queue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  getFilePath(): string {
    return this.filePath;
  }
}

export const db = new SpreadsheetDatabase(env.spreadsheetPath);
