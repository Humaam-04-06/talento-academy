import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeCourseAssignment } from '../../middleware/authorizeCourseAssignment';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  createAssignmentHandler,
  gradeSubmissionHandler,
  listAssignmentsHandler,
  listSubmissionsHandler,
  submitAssignmentHandler,
} from './assignment.controller';

const router = Router();

router.get('/', authenticate, listAssignmentsHandler);
router.post(
  '/',
  authenticate,
  authorizeRole('teacher', 'admin'),
  authorizeCourseAssignment,
  createAssignmentHandler
);
router.get('/:assignmentId/submissions', authenticate, listSubmissionsHandler);
router.post(
  '/:assignmentId/submissions',
  authenticate,
  authorizeRole('student'),
  submitAssignmentHandler
);
router.patch(
  '/submissions/:submissionId/grade',
  authenticate,
  authorizeRole('teacher', 'admin'),
  gradeSubmissionHandler
);

export default router;
