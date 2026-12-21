import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  deactivateTeacherHandler,
  getMyTeacherBatchesHandler,
  getMyTeacherCoursesHandler,
  getMyTeacherProfileHandler,
  getMyTeacherStudentsHandler,
  getTeacherDetailHandler,
  getTeachersHandler,
  patchMyTeacherProfileHandler,
  updateTeacherHandler,
} from './teacher.controller';

const router = Router();

// Teacher self-service routes (must come before /:teacherId)
router.get('/me', authenticate, authorizeRole('teacher'), getMyTeacherProfileHandler);
router.patch('/me', authenticate, authorizeRole('teacher'), patchMyTeacherProfileHandler);
router.get('/me/courses', authenticate, authorizeRole('teacher'), getMyTeacherCoursesHandler);
router.get('/me/batches', authenticate, authorizeRole('teacher'), getMyTeacherBatchesHandler);
router.get('/me/students', authenticate, authorizeRole('teacher'), getMyTeacherStudentsHandler);

// Admin-only teacher management
router.get('/', authenticate, authorizeRole('admin'), getTeachersHandler);
router.get('/:teacherId', authenticate, authorizeRole('admin'), getTeacherDetailHandler);
router.patch('/:teacherId', authenticate, authorizeRole('admin'), updateTeacherHandler);
router.patch(
  '/:teacherId/deactivate',
  authenticate,
  authorizeRole('admin'),
  deactivateTeacherHandler
);

export default router;
