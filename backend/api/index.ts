import type { Request, Response } from 'express';
import app from '../src/app';
import { connectDB } from '../src/config/db';

let dbConnectPromise: Promise<void> | null = null;

async function ensureDbConnected(): Promise<void> {
  if (!dbConnectPromise) {
    dbConnectPromise = connectDB().catch((err) => {
      dbConnectPromise = null;
      throw err;
    });
  }
  await dbConnectPromise;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  // /health can respond immediately even if DB is still connecting or offline
  if (req.url === '/health' || req.path === '/health') {
    app(req, res);
    return;
  }

  try {
    await ensureDbConnected();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Database connection failed';
    console.error('[vercel] DB connection error:', message);
    res.status(503).json({
      success: false,
      error: {
        message: 'Database is unavailable. Check MONGODB_URI on Vercel.',
        code: 'DATABASE_UNAVAILABLE',
      },
    });
    return;
  }

  app(req, res);
}
