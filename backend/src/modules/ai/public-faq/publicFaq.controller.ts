import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../../utils/apiResponse';
import { answerPublicFaq } from './publicFaq.service';
import { PublicFaqRequest } from './publicFaq.types';

export async function postPublicFaq(req: Request, res: Response): Promise<Response> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if ('studentId' in body || 'userId' in body) {
      return sendError(
        res,
        400,
        'The public FAQ assistant does not accept student or user identity fields',
        'AI_PUBLIC_FAQ_IDENTITY_REJECTED'
      );
    }

    const result = await answerPublicFaq(body as unknown as PublicFaqRequest);
    return sendSuccess(res, 200, result);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[ai.publicFaq] Unexpected error');
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
