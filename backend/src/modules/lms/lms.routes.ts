import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  getAssignments,
  getAssignmentSubmissions,
  getBatches,
  getEnrollments,
  getMyEnrollments,
  getMyStudentCourse,
  getMyStudentProfile,
  getMyTeacherBatches,
  getMyTeacherCourses,
  getMyTeacherProfile,
  getMyTeacherStudents,
  getStudents,
  getTeachers,
  patchBatch,
  patchEnrollment,
  patchMyStudentProfile,
  patchMyTeacherProfile,
  patchSubmissionGrade,
  postAssignment,
  postAssignmentSubmission,
  postBatch,
  postEnrollment,
  postTeacherAssignment,
} from './lms.controller';

export const studentsRouter = Router();
studentsRouter.get('/', authenticate, authorizeRole('admin'), getStudents);
studentsRouter.get('/me', authenticate, authorizeRole('student'), getMyStudentProfile);
studentsRouter.patch('/me', authenticate, authorizeRole('student'), patchMyStudentProfile);
studentsRouter.get('/me/courses/:courseId', authenticate, authorizeRole('student'), getMyStudentCourse);

export const teachersRouter = Router();
teachersRouter.get('/', authenticate, authorizeRole('admin'), getTeachers);
teachersRouter.post('/assignments', authenticate, authorizeRole('admin'), postTeacherAssignment);
teachersRouter.get('/me', authenticate, authorizeRole('teacher'), getMyTeacherProfile);
teachersRouter.patch('/me', authenticate, authorizeRole('teacher'), patchMyTeacherProfile);
teachersRouter.get('/me/courses', authenticate, authorizeRole('teacher'), getMyTeacherCourses);
teachersRouter.get('/me/batches', authenticate, authorizeRole('teacher'), getMyTeacherBatches);
teachersRouter.get('/me/students', authenticate, authorizeRole('teacher'), getMyTeacherStudents);

export const batchesRouter = Router();
batchesRouter.get('/', authenticate, authorizeRole('admin'), getBatches);
batchesRouter.post('/', authenticate, authorizeRole('admin'), postBatch);
batchesRouter.patch('/:batchId', authenticate, authorizeRole('admin'), patchBatch);

export const enrollmentsRouter = Router();
enrollmentsRouter.get('/me', authenticate, authorizeRole('student'), getMyEnrollments);
enrollmentsRouter.get('/', authenticate, authorizeRole('admin'), getEnrollments);
enrollmentsRouter.post('/', authenticate, authorizeRole('admin'), postEnrollment);
enrollmentsRouter.patch('/:enrollmentId', authenticate, authorizeRole('admin'), patchEnrollment);

export const assignmentsRouter = Router();
assignmentsRouter.get('/', authenticate, getAssignments);
assignmentsRouter.post('/', authenticate, authorizeRole('teacher'), postAssignment);
assignmentsRouter.get('/:assignmentId/submissions', authenticate, getAssignmentSubmissions);
assignmentsRouter.post('/:assignmentId/submissions', authenticate, authorizeRole('student'), postAssignmentSubmission);
assignmentsRouter.patch(
  '/submissions/:submissionId/grade',
  authenticate,
  authorizeRole('teacher'),
  patchSubmissionGrade
);
