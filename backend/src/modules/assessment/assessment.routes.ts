import { Router, type Response } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import { createAssessmentService } from './assessment.service';
import { memoryAssessmentStore } from '../ai/shared/memoryStores';
import type { AssessmentDifficulty } from './assessment.types';

const router = Router();
const assessmentService = createAssessmentService(memoryAssessmentStore);

function handleError(res: Response, error: unknown): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error('[assessment] Unexpected error:', error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

router.post(
  '/',
  authenticate,
  authorizeRole('student', 'teacher'),
  async (req, res) => {
    try {
      const topic = typeof req.body?.topic === 'string' ? req.body.topic : typeof req.body?.message === 'string' ? req.body.message : '';
      const difficulty = (req.body?.difficulty ?? 'beginner') as AssessmentDifficulty;
      const questionCount = Number(req.body?.questionCount ?? 5);
      const result = await assessmentService.generateAssessment({
        topic,
        difficulty,
        questionCount,
      });
      return sendSuccess(res, 200, result);
    } catch (error) {
      return handleError(res, error);
    }
  }
);

router.post(
  '/submit',
  authenticate,
  authorizeRole('student', 'teacher'),
  async (req, res) => {
    try {
      const result = await assessmentService.evaluateAssessmentSubmission({
        assessmentId: String(req.body?.assessmentId ?? ''),
        answers: Array.isArray(req.body?.answers) ? req.body.answers : [],
      });
      return sendSuccess(res, 200, result);
    } catch (error) {
      return handleError(res, error);
    }
  }
);

export default router;
