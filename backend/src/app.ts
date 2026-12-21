import cors from 'cors';
import express, { Request, Response } from 'express';
import admissionsRoutes from './modules/admissions/admission.routes';
import aiRoutes from './modules/ai/ai.routes';
import authRoutes from './modules/auth/auth.routes';
import coursesRoutes from './modules/courses/courses.routes';
import faqsRoutes from './modules/faqs/faqs.routes';
import inquiriesRoutes from './modules/inquiries/inquiries.routes';
import learningPathRoutes from './modules/learning-path/learningPath.routes';
import {
  assignmentsRouter,
  batchesRouter,
  enrollmentsRouter,
  studentsRouter,
  teachersRouter,
} from './modules/lms/lms.routes';
import mentorsRoutes from './modules/mentors/mentors.routes';
import quizRoutes from './modules/quizzes/quiz.routes';
import workshopsRoutes from './modules/workshops/workshops.routes';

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

app.use('/api/auth', authRoutes);
app.use('/api/admissions', admissionsRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/inquiries', inquiriesRoutes);
app.use('/api/faqs', faqsRoutes);
app.use('/api/workshops', workshopsRoutes);
app.use('/api/mentors', mentorsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/learning-path', learningPathRoutes);
app.use('/api/students', studentsRouter);
app.use('/api/teachers', teachersRouter);
app.use('/api/batches', batchesRouter);
app.use('/api/enrollments', enrollmentsRouter);
app.use('/api/assignments', assignmentsRouter);
app.use('/api/quizzes', quizRoutes);

export default app;
