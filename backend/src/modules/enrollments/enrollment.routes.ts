import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { getMyEnrollments } from '../lms/lms.controller';
import {
  listEnrollmentsHandler,
  placeStudentInBatchHandler,
  updateEnrollmentHandler,
} from './enrollment.controller';

const router = Router();

// Student self-service
router.get('/me', authenticate, authorizeRole('student'), getMyEnrollments);

// Admin-only batch placement & enrollment listing
router.get('/', authenticate, authorizeRole('admin'), listEnrollmentsHandler);
router.post('/', authenticate, authorizeRole('admin'), placeStudentInBatchHandler);
router.patch('/:enrollmentId', authenticate, authorizeRole('admin'), updateEnrollmentHandler);

export default router;
