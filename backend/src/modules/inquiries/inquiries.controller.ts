import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import { createInquiry, listInquiries } from './inquiries.service';

export async function submitInquiry(req: Request, res: Response): Promise<Response> {
  try {
    const {
      studentName,
      studentEmail,
      studentPhone,
      course,
      workshop,
      learningGoal,
      consent,
      profilePicture,
    } = req.body ?? {};

    if (!studentName || typeof studentName !== 'string' || studentName.trim().length < 2) {
      return sendError(
        res,
        400,
        'Student name is required and must be at least 2 characters',
        'VALIDATION_ERROR'
      );
    }

    if (
      !studentEmail ||
      typeof studentEmail !== 'string' ||
      !/^\S+@\S+\.\S+$/.test(studentEmail.trim())
    ) {
      return sendError(res, 400, 'A valid student email is required', 'VALIDATION_ERROR');
    }

    if (!learningGoal || typeof learningGoal !== 'string' || learningGoal.trim().length < 5) {
      return sendError(
        res,
        400,
        'Learning goal is required and must be at least 5 characters',
        'VALIDATION_ERROR'
      );
    }

    if (consent !== true) {
      return sendError(res, 400, 'Student consent must be accepted', 'VALIDATION_ERROR');
    }

    if (profilePicture !== undefined && profilePicture !== '') {
      if (typeof profilePicture !== 'string') {
        return sendError(res, 400, 'Profile picture must be a valid image string', 'VALIDATION_ERROR');
      }
      const trimmedPic = profilePicture.trim();
      const isDataImage = /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmedPic);
      const isHttpUrl = /^https?:\/\//i.test(trimmedPic);
      if (!isDataImage && !isHttpUrl) {
        return sendError(
          res,
          400,
          'Profile picture must be a PNG, JPG, WEBP, or GIF image',
          'VALIDATION_ERROR'
        );
      }
      if (isDataImage && trimmedPic.length > 3 * 1024 * 1024) {
        return sendError(res, 400, 'Profile picture must be smaller than 2 MB', 'VALIDATION_ERROR');
      }
    }

    const inquiry = await createInquiry({
      studentName,
      studentEmail,
      studentPhone: typeof studentPhone === 'string' ? studentPhone : undefined,
      course: typeof course === 'string' ? course : undefined,
      workshop: typeof workshop === 'string' ? workshop : undefined,
      learningGoal,
      consent,
      profilePicture: typeof profilePicture === 'string' ? profilePicture : undefined,
    });

    return sendSuccess(res, 201, inquiry);
  } catch (error) {
    if (error instanceof AppError) {
      return sendError(res, error.statusCode, error.message, error.code);
    }
    console.error('[inquiries.submitInquiry] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}

export async function getInquiries(_req: Request, res: Response): Promise<Response> {
  try {
    const inquiries = await listInquiries();
    return sendSuccess(res, 200, inquiries);
  } catch (error) {
    console.error('[inquiries.getInquiries] Unexpected error:', error);
    return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
  }
}
