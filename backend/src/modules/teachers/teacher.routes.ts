import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  getMyTeacherBatches,
  getMyTeacherCourses,
  getMyTeacherProfile,
  getMyTeacherStudents,
  patchMyTeacherProfile,
  postTeacherAssignment,
} from '../lms/lms.controller';
import {
  deactivateTeacherHandler,
  getTeacherDetailHandler,
  getTeachersHandler,
  updateTeacherHandler,
} from './teacher.controller';

const router = Router();

// Teacher self-service routes (must come before /:teacherId)
router.get('/me', authenticate, authorizeRole('teacher'), getMyTeacherProfile);
router.patch('/me', authenticate, authorizeRole('teacher'), patchMyTeacherProfile);
router.get('/me/courses', authenticate, authorizeRole('teacher'), getMyTeacherCourses);
router.get('/me/batches', authenticate, authorizeRole('teacher'), getMyTeacherBatches);
router.get('/me/students', authenticate, authorizeRole('teacher'), getMyTeacherStudents);

// Legacy compatibility route used by existing frontend
router.post('/assignments', authenticate, authorizeRole('admin'), postTeacherAssignment);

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
