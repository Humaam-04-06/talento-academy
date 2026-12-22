import { Request } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../../config/env';
import { User, UserRole } from '../../../models/User.model';
import { AppError } from '../../../utils/apiResponse';

export interface AuthenticatedAiUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface JwtPayload {
  sub?: string;
  role?: UserRole;
}

export const GUEST_AI_USER: AuthenticatedAiUser = {
  id: 'guest',
  name: '',
  email: '',
  role: 'student',
};

export async function optionalAuthenticatedUser(req: Request): Promise<AuthenticatedAiUser> {
  const header = req.header('authorization') || req.header('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return GUEST_AI_USER;
  }

  try {
    return await requireAuthenticatedUser(req);
  } catch {
    return GUEST_AI_USER;
  }
}

export async function requireAuthenticatedUser(req: Request): Promise<AuthenticatedAiUser> {
  const header = req.header('authorization') || req.header('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    throw new AppError('Sign in is required to use this AI feature', 401, 'AUTH_REQUIRED');
  }

  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as JwtPayload;
  } catch {
    throw new AppError('Your session is invalid or expired', 401, 'AUTH_INVALID_TOKEN');
  }

  if (!payload.sub) {
    throw new AppError('Your session is invalid or expired', 401, 'AUTH_INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError('Your session is invalid or expired', 401, 'AUTH_INVALID_TOKEN');
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export function rejectClientStudentId(body: unknown): void {
  if (!body || typeof body !== 'object') {
    return;
  }

  const record = body as Record<string, unknown>;
  if ('studentId' in record || 'userId' in record) {
    throw new AppError(
      'Student identity is taken from the authenticated session and cannot be supplied by the client',
      400,
      'AI_CLIENT_IDENTITY_REJECTED'
    );
  }
}
