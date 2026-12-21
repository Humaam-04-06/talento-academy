import cors from 'cors';
import express, { Request, Response } from 'express';
import admissionsRoutes from './modules/admissions/admission.routes';
import authRoutes from './modules/auth/auth.routes';
import coursesRoutes from './modules/courses/courses.routes';
import inquiriesRoutes from './modules/inquiries/inquiries.routes';
import learningPathRoutes from './modules/learning-path/learningPath.routes';

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/admissions', admissionsRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/inquiries', inquiriesRoutes);
app.use('/api/learning-path', learningPathRoutes);

export default app;
