import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../../utils/apiResponse';
import { optionalAuthenticatedUser, rejectClientStudentId } from '../shared/requireAuth';
import { beginSse, endSse, writeSse } from '../shared/sse';
import { adviseCourse, streamAdviseCourse } from './courseAdvisor.service';
import { CourseAdvisorRequest } from './courseAdvisor.types';

export async function postCourseAdvisor(req: Request, res: Response): Promise<Response> {
  try {
    rejectClientStudentId(req.body);
    const user = await optionalAuthenticatedUser(req);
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

export async function postCourseAdvisorStream(req: Request, res: Response): Promise<void> {
  try {
    rejectClientStudentId(req.body);
    const user = await optionalAuthenticatedUser(req);
    beginSse(res);
    const result = await streamAdviseCourse(user, (req.body ?? {}) as CourseAdvisorRequest, (text) => {
      writeSse(res, 'token', { text });
    });
    writeSse(res, 'done', result);
    endSse(res);
  } catch (error) {
    if (!res.headersSent) {
      if (error instanceof AppError) {
        sendError(res, error.statusCode, error.message, error.code);
        return;
      }
      sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
      return;
    }
    const message = error instanceof AppError ? error.message : 'Course advisor is temporarily unavailable';
    writeSse(res, 'error', { message });
    endSse(res);
  }
}
