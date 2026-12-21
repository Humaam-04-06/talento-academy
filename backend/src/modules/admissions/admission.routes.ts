import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  getAdmission,
  listAdmissions,
  listMyAdmissions,
  patchAdmissionStatus,
  submitAdmission,
} from './admission.controller';

const router = Router();

// Public student admission submission
router.post('/', submitAdmission);

// Authenticated student can read only their own applications
router.get('/me', authenticate, authorizeRole('student'), listMyAdmissions);

// Admin-only admission management
router.get('/', authenticate, authorizeRole('admin'), listAdmissions);
router.get('/:id', authenticate, authorizeRole('admin'), getAdmission);
router.patch('/:id/status', authenticate, authorizeRole('admin'), patchAdmissionStatus);

export default router;
