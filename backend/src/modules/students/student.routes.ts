import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  getMyStudentCourseHandler,
  getMyStudentProfileHandler,
  getStudentsHandler,
  patchMyStudentProfileHandler,
} from './student.controller';

const router = Router();

router.get('/', authenticate, authorizeRole('admin'), getStudentsHandler);
router.get('/me', authenticate, authorizeRole('student'), getMyStudentProfileHandler);
router.patch('/me', authenticate, authorizeRole('student'), patchMyStudentProfileHandler);
router.get('/me/courses/:courseId', authenticate, authorizeRole('student'), getMyStudentCourseHandler);

export default router;
