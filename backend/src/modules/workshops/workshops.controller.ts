import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  createWorkshop,
  archiveWorkshop,
  closeWorkshop,
  deleteWorkshop,
  getWorkshopById,
  listAllWorkshops,
  listPublicWorkshops,
  publishWorkshop,
  updateWorkshop,
} from './workshops.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[workshops.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function getPublicWorkshops(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listPublicWorkshops());
  } catch (error) {
    return handleError(res, error, 'getPublicWorkshops');
  }
}

export async function getAdminWorkshops(_req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listAllWorkshops());
  } catch (error) {
    return handleError(res, error, 'getAdminWorkshops');
  }
}

export async function getWorkshopHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getWorkshopById(String(req.params.workshopId)));
  } catch (error) {
    return handleError(res, error, 'getWorkshop');
  }
}

export async function createWorkshopHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { title, description, schedule, mentor } = req.body ?? {};
    if (!title || !description || !schedule?.startDate || !mentor) {
      return sendError(
        res,
        400,
        'title, description, schedule.startDate, and mentor are required',
        'VALIDATION_ERROR'
      );
    }
    return sendSuccess(res, 201, await createWorkshop(req.body));
  } catch (error) {
    return handleError(res, error, 'createWorkshop');
  }
}

export async function updateWorkshopHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await updateWorkshop(String(req.params.workshopId), req.body ?? {})
    );
  } catch (error) {
    return handleError(res, error, 'updateWorkshop');
  }
}

export async function publishWorkshopHandler(req: Request, res: Response): Promise<Response> {
  try {
    const isPublished =
      typeof req.body?.isPublished === 'boolean' ? req.body.isPublished : true;
    return sendSuccess(
      res,
      200,
      await publishWorkshop(String(req.params.workshopId), isPublished)
    );
  } catch (error) {
    return handleError(res, error, 'publishWorkshop');
  }
}

export async function closeWorkshopHandler(req: Request, res: Response): Promise<Response> {
  try { return sendSuccess(res, 200, await closeWorkshop(String(req.params.workshopId))); }
  catch (error) { return handleError(res, error, 'closeWorkshop'); }
}

export async function archiveWorkshopHandler(req: Request, res: Response): Promise<Response> {
  try { return sendSuccess(res, 200, await archiveWorkshop(String(req.params.workshopId))); }
  catch (error) { return handleError(res, error, 'archiveWorkshop'); }
}

export async function deleteWorkshopHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await deleteWorkshop(String(req.params.workshopId)));
  } catch (error) {
    return handleError(res, error, 'deleteWorkshop');
  }
}
