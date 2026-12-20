import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { CourseTeacherAssignment } from '../models/CourseTeacherAssignment.model';
import { sendError } from '../utils/apiResponse';

/**
 * Ensures a TEACHER is actively assigned to the target course (and optional batch)
 * via CourseTeacherAssignment. ADMIN users bypass this check.
 */
export async function authorizeCourseAssignment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    sendError(res, 401, 'Authentication is required', 'AUTH_REQUIRED');
    return;
  }

  if (req.user.role === 'admin') {
    next();
    return;
  }

  if (req.user.role !== 'teacher') {
    sendError(
      res,
      403,
      'Only assigned teachers or admins can access this course resource',
      'AUTH_FORBIDDEN'
    );
    return;
  }

  const courseId =
    (typeof req.params.courseId === 'string' && req.params.courseId) ||
    (typeof req.params.id === 'string' && req.params.id) ||
    (typeof req.body?.courseId === 'string' && req.body.courseId) ||
    (typeof req.body?.course === 'string' && req.body.course) ||
    '';

  if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
    sendError(res, 400, 'A valid course ID is required', 'VALIDATION_ERROR');
    return;
  }

  const batchId =
    (typeof req.params.batchId === 'string' && req.params.batchId) ||
    (typeof req.body?.batchId === 'string' && req.body.batchId) ||
    (typeof req.body?.batch === 'string' && req.body.batch) ||
    '';

  try {
    const query: Record<string, unknown> = {
      course: courseId,
      teacher: req.user.id,
      isActive: true,
    };

    if (batchId && mongoose.Types.ObjectId.isValid(batchId)) {
      query.$or = [{ batch: batchId }, { batch: null }];
    }

    const assignment = await CourseTeacherAssignment.findOne(query);
    if (!assignment) {
      sendError(
        res,
        403,
        'You are not assigned to this course or batch',
        'COURSE_ASSIGNMENT_FORBIDDEN'
      );
      return;
    }

    next();
  } catch (error) {
    console.error('[authorizeCourseAssignment] Unexpected error:', error);
    sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
