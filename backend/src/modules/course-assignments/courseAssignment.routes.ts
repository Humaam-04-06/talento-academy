import { Request, Response, Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  assignTeacherToCourse,
  listAllCourseAssignments,
  listAssignmentsByCourse,
  listAssignmentsByTeacher,
  unassignTeacher,
} from './courseAssignment.service';

const router = Router();

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[course-assignments.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

router.use(authenticate, authorizeRole('admin'));

router.get('/', async (_req: Request, res: Response) => {
  try {
    return sendSuccess(res, 200, await listAllCourseAssignments());
  } catch (error) {
    return handleError(res, error, 'listAll');
  }
});

router.get('/course/:courseId', async (req: Request, res: Response) => {
  try {
    return sendSuccess(res, 200, await listAssignmentsByCourse(String(req.params.courseId)));
  } catch (error) {
    return handleError(res, error, 'listByCourse');
  }
});

router.get('/teacher/:teacherId', async (req: Request, res: Response) => {
  try {
    return sendSuccess(res, 200, await listAssignmentsByTeacher(String(req.params.teacherId)));
  } catch (error) {
    return handleError(res, error, 'listByTeacher');
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { courseId, teacherId, batchId } = req.body ?? {};
    if (!courseId || !teacherId) {
      return sendError(res, 400, 'courseId and teacherId are required', 'VALIDATION_ERROR');
    }
    const assignment = await assignTeacherToCourse({
      courseId: String(courseId),
      teacherId: String(teacherId),
      batchId: typeof batchId === 'string' && batchId.trim() ? batchId.trim() : null,
      assignedByUserId: req.user!.id,
    });
    return sendSuccess(res, 201, assignment);
  } catch (error) {
    return handleError(res, error, 'assign');
  }
});

router.delete('/:assignmentId', async (req: Request, res: Response) => {
  try {
    return sendSuccess(res, 200, await unassignTeacher(String(req.params.assignmentId)));
  } catch (error) {
    return handleError(res, error, 'unassign');
  }
});

export default router;
