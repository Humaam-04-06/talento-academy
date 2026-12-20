import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../../utils/apiResponse';
import { rejectClientStudentId, requireAuthenticatedUser } from '../shared/requireAuth';
import { adviseCourse } from './courseAdvisor.service';
import { CourseAdvisorRequest } from './courseAdvisor.types';

export async function postCourseAdvisor(req: Request, res: Response): Promise<Response> {
  try {
    rejectClientStudentId(req.body);
    const user = await requireAuthenticatedUser(req);
    const result = await adviseCourse(user, (req.body ?? {}) as CourseAdvisorRequest);
    return sendSuccess(res, 200, result);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[ai.courseAdvisor] Unexpected error');
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
