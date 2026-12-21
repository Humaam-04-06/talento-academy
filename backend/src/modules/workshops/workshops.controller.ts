import { Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/apiResponse';
import { listPublicWorkshops } from './workshops.service';

export async function getPublicWorkshops(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listPublicWorkshops());
  } catch (error) {
    console.error('[workshops.getPublicWorkshops] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
