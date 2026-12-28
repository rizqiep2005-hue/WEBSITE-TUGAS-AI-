import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  spreadsheetPath: path.resolve(
    process.cwd(),
    process.env.SPREADSHEET_PATH || './data/budgetin_database.xlsx'
  ),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  sessionDays: Number(process.env.SESSION_DAYS) || 7,
};
