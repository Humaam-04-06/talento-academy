import { Request, Response } from 'express';
import { BatchStatus } from '../../models/Batch.model';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import { createBatch, getBatchById, listBatches, updateBatch } from './batch.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[batches.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function listBatchesHandler(req: Request, res: Response): Promise<Response> {
  try {
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    return sendSuccess(res, 200, await listBatches({ courseId, status }));
  } catch (error) {
    return handleError(res, error, 'list');
  }
}

export async function getBatchHandler(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getBatchById(String(req.params.batchId)));
  } catch (error) {
    return handleError(res, error, 'get');
  }
}

function readSchedule(body: Record<string, unknown> | undefined) {
  const nested =
    body?.schedule && typeof body.schedule === 'object' && !Array.isArray(body.schedule)
      ? (body.schedule as Record<string, unknown>)
      : {};
  const startDate = nested.startDate ?? body?.startDate;
  const endDate = nested.endDate ?? body?.endDate;
  const days = nested.days ?? body?.days;
  const timeSlot = nested.timeSlot ?? body?.timeSlot;
  const timezone = nested.timezone ?? body?.timezone;
  const hasSchedule =
    startDate !== undefined ||
    endDate !== undefined ||
    days !== undefined ||
    timeSlot !== undefined ||
    timezone !== undefined;

  if (!hasSchedule) {
    return undefined;
  }

  return {
    startDate: typeof startDate === 'string' || startDate instanceof Date ? startDate : undefined,
    endDate: typeof endDate === 'string' || endDate instanceof Date ? endDate : undefined,
    days: Array.isArray(days) ? days.map(String) : undefined,
    timeSlot: typeof timeSlot === 'string' ? timeSlot : undefined,
    timezone: typeof timezone === 'string' ? timezone : undefined,
  };
}

export async function createBatchHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { courseId, name } = req.body ?? {};
    if (!courseId || !name || typeof name !== 'string' || !name.trim()) {
      return sendError(res, 400, 'courseId and name are required', 'VALIDATION_ERROR');
    }
    const schedule = readSchedule(req.body);
    if (!schedule?.startDate || !schedule?.endDate) {
      return sendError(res, 400, 'startDate and endDate are required', 'VALIDATION_ERROR');
    }
    if (!schedule.timeSlot?.trim()) {
      return sendError(res, 400, 'Class time is required', 'VALIDATION_ERROR');
    }
    if (!schedule.days?.length) {
      return sendError(res, 400, 'Select at least one class day', 'VALIDATION_ERROR');
    }
    const batch = await createBatch(
      {
        courseId: String(courseId),
        name,
        teacherIds: Array.isArray(req.body.teacherIds)
          ? req.body.teacherIds.map(String)
          : undefined,
        schedule,
        capacity: typeof req.body.capacity === 'number' ? req.body.capacity : undefined,
        status: req.body.status,
      },
      req.user!.id
    );
    return sendSuccess(res, 201, batch);
  } catch (error) {
    return handleError(res, error, 'create');
  }
}

export async function updateBatchHandler(req: Request, res: Response): Promise<Response> {
  try {
    const body = { ...(req.body ?? {}) } as Record<string, unknown>;
    const schedule = readSchedule(body);
    const batch = await updateBatch(
      String(req.params.batchId),
      {
        name: typeof body.name === 'string' ? body.name : undefined,
        teacherIds: Array.isArray(body.teacherIds) ? body.teacherIds.map(String) : undefined,
        schedule,
        capacity: typeof body.capacity === 'number' ? body.capacity : undefined,
        status: typeof body.status === 'string' ? (body.status as BatchStatus) : undefined,
      },
      req.user!.id
    );
    return sendSuccess(res, 200, batch);
  } catch (error) {
    return handleError(res, error, 'update');
  }
}
