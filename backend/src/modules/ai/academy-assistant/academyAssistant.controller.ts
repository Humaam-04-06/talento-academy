import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../../utils/apiResponse';
import { rejectClientStudentId, requireAuthenticatedUser } from '../shared/requireAuth';
import { answerAcademyAssistant } from './academyAssistant.service';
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
