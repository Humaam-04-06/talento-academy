import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  createAssignment,
  gradeAssignmentSubmission,
  listAssignmentsForUser,
  listSubmissionsForAssignment,
  submitAssignment,
} from './assignment.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[assignments.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function listAssignmentsHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await listAssignmentsForUser(req.user!.id, req.user!.role, {
        courseId: typeof req.query.courseId === 'string' ? req.query.courseId : undefined,
        batchId: typeof req.query.batchId === 'string' ? req.query.batchId : undefined,
      })
    );
  } catch (error) {
    return handleError(res, error, 'list');
  }
}

export async function createAssignmentHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { courseId, batchId, title, instructions, dueAt, status } = req.body ?? {};
    if (!courseId || !title || !instructions) {
      return sendError(
        res,
        400,
        'courseId, title, and instructions are required',
        'VALIDATION_ERROR'
      );
    }
    const assignment = await createAssignment(req.user!.id, {
      courseId: String(courseId),
      batchId: typeof batchId === 'string' && batchId.trim() ? batchId.trim() : undefined,
      title: String(title),
      instructions: String(instructions),
      dueAt,
      status,
    });
    return sendSuccess(res, 201, assignment);
  } catch (error) {
    return handleError(res, error, 'create');
  }
}

export async function submitAssignmentHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { content, fileUrl } = req.body ?? {};
    if (!content || typeof content !== 'string' || !content.trim()) {
      return sendError(res, 400, 'Submission content is required', 'VALIDATION_ERROR');
    }
    const submission = await submitAssignment(req.user!.id, String(req.params.assignmentId), {
      content,
      fileUrl: typeof fileUrl === 'string' ? fileUrl : undefined,
    });
    return sendSuccess(res, 201, submission);
  } catch (error) {
    return handleError(res, error, 'submit');
  }
}

export async function listSubmissionsHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await listSubmissionsForAssignment(
        req.user!.id,
        req.user!.role,
        String(req.params.assignmentId)
      )
    );
  } catch (error) {
    return handleError(res, error, 'submissions');
  }
}

export async function gradeSubmissionHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { score, feedback } = req.body ?? {};
    if (typeof score !== 'number' || score < 0 || score > 100) {
      return sendError(res, 400, 'score must be a number between 0 and 100', 'VALIDATION_ERROR');
    }
    const role = req.user!.role === 'admin' ? 'admin' : 'teacher';
    const submission = await gradeAssignmentSubmission(
      req.user!.id,
      role,
      String(req.params.submissionId),
      { score, feedback: typeof feedback === 'string' ? feedback : undefined }
    );
    return sendSuccess(res, 200, submission);
  } catch (error) {
    return handleError(res, error, 'grade');
  }
}
