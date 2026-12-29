import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { db } from './config/spreadsheetDb';
import authRoutes from './routes/authRoutes';
import categoryRoutes from './routes/categoryRoutes';
import transactionRoutes from './routes/transactionRoutes';
import budgetRoutes from './routes/budgetRoutes';
import savingsRoutes from './routes/savingsRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware';

const app = express();

app.use(
  cors({
    origin: env.corsOrigin.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'BudgetIn API',
    database: 'google sheets',
  });
});

app.use('/api', async (_req, _res, next) => {
  try {
    await db.refresh();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/savings', savingsRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function bootstrap(): Promise<void> {
  await db.init();
  app.listen(env.port, () => {
    console.log(`[BudgetIn] Server berjalan di http://localhost:${env.port}`);
    console.log(`[BudgetIn] Database spreadsheet: ${db.getFilePath()}`);
  });
}

bootstrap().catch((err) => {
  console.error('[BudgetIn] Gagal memulai server:', err);
  process.exit(1);
});

export default app;
