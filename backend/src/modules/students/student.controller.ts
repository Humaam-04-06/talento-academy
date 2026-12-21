import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  getStudentCourseDetail,
  getStudentProfile,
  listStudents,
  updateStudentProfile,
} from './student.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[students.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function getStudentsHandler(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listStudents());
  } catch (error) {
    return handleError(res, error, 'list');
  }
}

export async function getMyStudentProfileHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getStudentProfile(req.user!.id));
  } catch (error) {
    return handleError(res, error, 'me');
  }
}

export async function patchMyStudentProfileHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await updateStudentProfile(req.user!.id, req.body ?? {}));
  } catch (error) {
    return handleError(res, error, 'updateMe');
  }
}

export async function getMyStudentCourseHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await getStudentCourseDetail(req.user!.id, String(req.params.courseId))
    );
  } catch (error) {
    return handleError(res, error, 'myCourse');
  }
}
