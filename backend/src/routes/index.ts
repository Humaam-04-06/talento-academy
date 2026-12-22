import { Router } from 'express';
import admissionsRoutes from '../modules/admissions/admission.routes';
import aiRoutes from '../modules/ai/ai.routes';
import assignmentRoutes from '../modules/assignments/assignment.routes';
import authRoutes from '../modules/auth/auth.routes';
import batchRoutes from '../modules/batches/batch.routes';
import courseAssignmentRoutes from '../modules/course-assignments/courseAssignment.routes';
import coursesRoutes from '../modules/courses/courses.routes';
import enrollmentRoutes from '../modules/enrollments/enrollment.routes';
import faqsRoutes from '../modules/faqs/faqs.routes';
import inquiriesRoutes from '../modules/inquiries/inquiries.routes';
import learningPathRoutes from '../modules/learning-path/learningPath.routes';
import studentsRouter from '../modules/students/student.routes';
import mentorsRoutes from '../modules/mentors/mentors.routes';
import quizRoutes from '../modules/quizzes/quiz.routes';
import settingsRoutes from '../modules/settings/settings.routes';
import teacherRoutes from '../modules/teachers/teacher.routes';
import workshopsRoutes from '../modules/workshops/workshops.routes';

const apiRouter = Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/admissions', admissionsRoutes);
apiRouter.use('/courses', coursesRoutes);
apiRouter.use('/teachers', teacherRoutes);
apiRouter.use('/course-assignments', courseAssignmentRoutes);
apiRouter.use('/batches', batchRoutes);
apiRouter.use('/enrollments', enrollmentRoutes);
apiRouter.use('/assignments', assignmentRoutes);
apiRouter.use('/students', studentsRouter);
apiRouter.use('/inquiries', inquiriesRoutes);
apiRouter.use('/faqs', faqsRoutes);
apiRouter.use('/workshops', workshopsRoutes);
apiRouter.use('/mentors', mentorsRoutes);
apiRouter.use('/ai', aiRoutes);
apiRouter.use('/learning-path', learningPathRoutes);
apiRouter.use('/quizzes', quizRoutes);
apiRouter.use('/settings', settingsRoutes);

export {
  aiRoutes,
  assignmentRoutes as assignmentsRouter,
  batchRoutes as batchesRouter,
  courseAssignmentRoutes,
  enrollmentRoutes as enrollmentsRouter,
  studentsRouter,
  teacherRoutes as teachersRouter,
};

export default apiRouter;
