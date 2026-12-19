import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import { loginUser, registerUser } from './auth.service';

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

    if (!password || typeof password !== 'string' || password.length < 6) {
      return sendError(
        res,
        400,
        'Password is required and must be at least 6 characters',
        'VALIDATION_ERROR'
      );
    }

    // Public registration always creates a student account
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
