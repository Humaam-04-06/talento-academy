import cors from 'cors';
import express, { Request, Response } from 'express';
import apiRouter from './routes';

const app = express();

app.use(cors());
app.use(express.json({ limit: '8mb' }));

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiRouter);

export default app;
