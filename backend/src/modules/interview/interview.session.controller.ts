import type { Request, Response } from 'express';
import { AiIntegrationError } from '../../integrations/aiHttp';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  getInterviewSession,
  listInterviewSessions,
  startInterviewSession,
  submitInterviewTurn,
  type StartInterviewInput,
} from './interview.session.service';

function handleError(res: Response, error: unknown, operation: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  if (error instanceof AiIntegrationError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[interview.session.${operation}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

function studentId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication token is required', 401, 'AUTH_REQUIRED');
  }
  return req.user.id;
}

export async function startInterviewSessionHandler(req: Request, res: Response): Promise<Response> {
  try {
    const body = (req.body ?? {}) as StartInterviewInput;
    return sendSuccess(res, 201, await startInterviewSession(studentId(req), body));
  } catch (error) {
    return handleError(res, error, 'start');
  }
}

export async function submitInterviewTurnHandler(req: Request, res: Response): Promise<Response> {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message : '';
    return sendSuccess(
      res,
      200,
      await submitInterviewTurn(studentId(req), String(req.params.sessionId), message)
    );
  } catch (error) {
    return handleError(res, error, 'turn');
  }
}

export async function listInterviewSessionsHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listInterviewSessions(studentId(req)));
  } catch (error) {
    return handleError(res, error, 'list');
  }
}

export async function getInterviewSessionHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getInterviewSession(studentId(req), String(req.params.sessionId)));
  } catch (error) {
    return handleError(res, error, 'get');
  }
}
