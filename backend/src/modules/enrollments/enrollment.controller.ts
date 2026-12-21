import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  listEnrollments,
  listMyEnrollments,
  placeStudentInBatch,
  updateEnrollmentStatus,
} from './enrollment.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[enrollments.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function listEnrollmentsHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await listEnrollments({
        batchId: typeof req.query.batchId === 'string' ? req.query.batchId : undefined,
        studentId: typeof req.query.studentId === 'string' ? req.query.studentId : undefined,
        courseId: typeof req.query.courseId === 'string' ? req.query.courseId : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
      })
    );
  } catch (error) {
    return handleError(res, error, 'list');
  }
}

export async function placeStudentInBatchHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { studentId, courseId, batchId, applicationId } = req.body ?? {};
    if (!studentId || !courseId || !batchId) {
      return sendError(
        res,
        400,
        'studentId, courseId, and batchId are required',
        'VALIDATION_ERROR'
      );
    }
    const enrollment = await placeStudentInBatch({
      studentId: String(studentId),
      courseId: String(courseId),
      batchId: String(batchId),
      applicationId: typeof applicationId === 'string' ? applicationId : undefined,
      adminUserId: req.user!.id,
    });
    return sendSuccess(res, 201, enrollment);
  } catch (error) {
    return handleError(res, error, 'place');
  }
}

export async function getMyEnrollmentsHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listMyEnrollments(req.user!.id));
  } catch (error) {
    return handleError(res, error, 'me');
  }
}

export async function updateEnrollmentHandler(req: Request, res: Response): Promise<Response> {
  try {
    const enrollment = await updateEnrollmentStatus(
      String(req.params.enrollmentId),
      req.body ?? {},
      req.user!.id
    );
    return sendSuccess(res, 200, enrollment);
  } catch (error) {
    return handleError(res, error, 'update');
  }
}
