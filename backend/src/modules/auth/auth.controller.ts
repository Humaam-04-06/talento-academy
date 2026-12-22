import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import { isStrongPassword, PASSWORD_REQUIREMENT_MESSAGE } from '../../utils/password';
import {
  acceptTeacherInvite,
  changePassword,
  inviteTeacher,
  loginUser,
  previewTeacherInvite,
  registerUser,
} from './auth.service';

export async function register(req: Request, res: Response): Promise<Response> {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return sendError(
        res,
        400,
        'Name is required and must be at least 2 characters',
        'VALIDATION_ERROR'
      );
    }

    if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return sendError(res, 400, 'A valid email address is required', 'VALIDATION_ERROR');
    }

    if (!password || typeof password !== 'string' || !isStrongPassword(password)) {
      return sendError(res, 400, PASSWORD_REQUIREMENT_MESSAGE, 'VALIDATION_ERROR');
    }

    // Never honor a client-supplied role field — public registration is always student
    const result = await registerUser({
      name,
      email,
      password,
      role: 'student',
    });

    return sendSuccess(res, 201, result);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[auth.register] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function login(req: Request, res: Response): Promise<Response> {
  try {
    const { email, password } = req.body ?? {};

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return sendError(res, 400, 'Email and password are required', 'VALIDATION_ERROR');
    }

    const result = await loginUser({ email, password });
    return sendSuccess(res, 200, result);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[auth.login] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function inviteTeacherHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { name, email, bio, expertise } = req.body ?? {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return sendError(res, 400, 'Teacher name is required', 'VALIDATION_ERROR');
    }
    if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return sendError(res, 400, 'A valid teacher email is required', 'VALIDATION_ERROR');
    }
    if (!req.user) {
      return sendError(res, 401, 'Authentication required', 'AUTH_REQUIRED');
    }

    const result = await inviteTeacher({
      name,
      email,
      bio: typeof bio === 'string' ? bio : undefined,
      expertise: Array.isArray(expertise)
        ? expertise.filter((item): item is string => typeof item === 'string')
        : undefined,
      invitedByUserId: req.user.id,
    });

    return sendSuccess(res, 201, result);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[auth.inviteTeacher] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function previewTeacherInviteHandler(req: Request, res: Response): Promise<Response> {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    if (!token || token.trim().length < 16) {
      return sendError(res, 400, 'A valid invitation token is required', 'VALIDATION_ERROR');
    }
    return sendSuccess(res, 200, await previewTeacherInvite(token));
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[auth.previewTeacherInvite] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function acceptTeacherInviteHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { token, password, name, email } = req.body ?? {};

    if (!token || typeof token !== 'string' || token.trim().length < 16) {
      return sendError(res, 400, 'A valid invitation token is required', 'VALIDATION_ERROR');
    }
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return sendError(res, 400, 'Name is required and must be at least 2 characters', 'VALIDATION_ERROR');
    }
    if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return sendError(res, 400, 'A valid email address is required', 'VALIDATION_ERROR');
    }
    if (!password || typeof password !== 'string' || !isStrongPassword(password)) {
      return sendError(res, 400, PASSWORD_REQUIREMENT_MESSAGE, 'VALIDATION_ERROR');
    }

    const result = await acceptTeacherInvite({ token, password, name, email });
    return sendSuccess(res, 200, result);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[auth.acceptTeacherInvite] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function changePasswordHandler(req: Request, res: Response): Promise<Response> {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (!req.user) {
      return sendError(res, 401, 'Authentication required', 'AUTH_REQUIRED');
    }
    if (!currentPassword || typeof currentPassword !== 'string') {
      return sendError(res, 400, 'Current password is required', 'VALIDATION_ERROR');
    }
    if (!newPassword || typeof newPassword !== 'string' || !isStrongPassword(newPassword)) {
      return sendError(res, 400, PASSWORD_REQUIREMENT_MESSAGE, 'VALIDATION_ERROR');
    }
    return sendSuccess(res, 200, await changePassword(req.user.id, currentPassword, newPassword));
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[auth.changePassword] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
