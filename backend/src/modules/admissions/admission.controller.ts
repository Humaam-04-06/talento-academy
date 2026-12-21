import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  getAdmissionApplicationById,
  listAdmissionApplications,
  listMyAdmissionApplications,
  submitAdmissionApplication,
  updateAdmissionStatus,
} from './admission.service';
import {
  validateStatusUpdateBody,
  validateSubmitAdmissionBody,
} from './admission.validation';

export async function submitAdmission(req: Request, res: Response): Promise<Response> {
  try {
    const { data, error } = validateSubmitAdmissionBody(req.body);
    if (error || !data) {
      return sendError(res, 400, error || 'Invalid admission payload', 'VALIDATION_ERROR');
    }

    const application = await submitAdmissionApplication(data);
    return sendSuccess(res, 201, {
      id: application._id.toString(),
      applicationId: application.applicationId,
      status: application.status,
      course: application.course,
      createdAt: application.createdAt,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[admissions.submit] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function listMyAdmissions(req: Request, res: Response): Promise<Response> {
  try {
    if (!req.user) {
      return sendError(res, 401, 'Authentication required', 'AUTH_REQUIRED');
    }
    const applications = await listMyAdmissionApplications(req.user.id);
    return sendSuccess(res, 200, applications);
  } catch (error) {
    console.error('[admissions.me] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function listAdmissions(req: Request, res: Response): Promise<Response> {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const applications = await listAdmissionApplications(status);
    return sendSuccess(res, 200, applications);
  } catch (error) {
    console.error('[admissions.list] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function getAdmission(req: Request, res: Response): Promise<Response> {
  try {
    const application = await getAdmissionApplicationById(String(req.params.id));
    return sendSuccess(res, 200, application);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[admissions.get] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function patchAdmissionStatus(req: Request, res: Response): Promise<Response> {
  try {
    const { status, reviewNotes, error } = validateStatusUpdateBody(req.body);
    if (error || !status) {
      return sendError(res, 400, error || 'Invalid status update payload', 'VALIDATION_ERROR');
    }
    if (!req.user) {
      return sendError(res, 401, 'Authentication required', 'AUTH_REQUIRED');
    }

    const updated = await updateAdmissionStatus(
      String(req.params.id),
      status,
      req.user.id,
      reviewNotes
    );
    return sendSuccess(res, 200, updated);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[admissions.patchStatus] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
