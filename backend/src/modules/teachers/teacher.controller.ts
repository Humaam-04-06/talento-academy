import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  deactivateTeacher,
  getTeacherById,
  listAllTeachers,
  updateTeacher,
} from './teacher.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[teachers.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function getTeachersHandler(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listAllTeachers());
  } catch (error) {
    return handleError(res, error, 'list');
  }
}

export async function getTeacherDetailHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getTeacherById(String(req.params.teacherId)));
  } catch (error) {
    return handleError(res, error, 'detail');
  }
}

export async function updateTeacherHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await updateTeacher(String(req.params.teacherId), req.body ?? {}));
  } catch (error) {
    return handleError(res, error, 'update');
  }
}

export async function deactivateTeacherHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await deactivateTeacher(String(req.params.teacherId)));
  } catch (error) {
    return handleError(res, error, 'deactivate');
  }
}
