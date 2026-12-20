import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, UserRole } from '../models/User.model';
import { sendError } from '../utils/apiResponse';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface JwtPayload {
  sub?: string;
  role?: UserRole;
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.header('authorization') || req.header('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    sendError(res, 401, 'Authentication token is required', 'AUTH_REQUIRED');
    return;
  }

  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as JwtPayload;
  } catch {
    sendError(res, 401, 'Invalid or expired authentication token', 'AUTH_INVALID_TOKEN');
    return;
  }

  if (!payload.sub) {
    sendError(res, 401, 'Invalid token payload', 'AUTH_INVALID_TOKEN');
    return;
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      sendError(res, 401, 'User account not found', 'AUTH_INVALID_TOKEN');
      return;
    }

    if (user.status !== 'active') {
      sendError(res, 403, 'User account is not active', 'AUTH_ACCOUNT_INACTIVE');
      return;
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      email: user.email,
      name: user.name,
    };

    next();
  } catch (error) {
    console.error('[authenticate] Unexpected error:', error);
    sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
