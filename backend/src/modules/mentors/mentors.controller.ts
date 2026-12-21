import { Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/apiResponse';
import { listPublicMentors } from './mentors.service';

export async function getPublicMentors(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listPublicMentors());
  } catch (error) {
    console.error('[mentors.getPublicMentors] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
