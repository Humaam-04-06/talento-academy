import { Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/apiResponse';
import { listPublicFaqs } from './faqs.service';

export async function getPublicFaqs(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listPublicFaqs());
  } catch (error) {
    console.error('[faqs.getPublicFaqs] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
