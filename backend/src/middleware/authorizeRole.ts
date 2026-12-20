import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../models/User.model';
import { sendError } from '../utils/apiResponse';

export function authorizeRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 401, 'Authentication is required', 'AUTH_REQUIRED');
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      sendError(
        res,
        403,
        'You do not have permission to perform this action',
        'AUTH_FORBIDDEN'
      );
      return;
    }

    next();
  };
}
