import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../../utils/apiResponse';
import { rejectClientStudentId, requireAuthenticatedUser } from '../shared/requireAuth';
import { beginSse, endSse, writeSse } from '../shared/sse';
import { answerAcademyAssistant, streamAcademyAssistant } from './academyAssistant.service';
import { AcademyAssistantRequest } from './academyAssistant.types';

export async function postAcademyAssistant(req: Request, res: Response): Promise<Response> {
  try {
    rejectClientStudentId(req.body);
    const user = await requireAuthenticatedUser(req);
    const result = await answerAcademyAssistant(user, (req.body ?? {}) as AcademyAssistantRequest);
    return sendSuccess(res, 200, result);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[ai.academyAssistant] Unexpected error');
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function postAcademyAssistantStream(req: Request, res: Response): Promise<void> {
  try {
    rejectClientStudentId(req.body);
    const user = await requireAuthenticatedUser(req);
    beginSse(res);
    const result = await streamAcademyAssistant(user, (req.body ?? {}) as AcademyAssistantRequest, (text) => {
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
    const message = error instanceof AppError ? error.message : 'Academy assistant is temporarily unavailable';
    writeSse(res, 'error', { message });
    endSse(res);
  }
}
