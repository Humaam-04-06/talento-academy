import { Request, Response, Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import { getAcademySettings, updateAcademySettings } from './settings.service';

const router = Router();

function handleError(res: Response, error: unknown): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error('[settings] Unexpected error:', error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

router.get('/', authenticate, authorizeRole('admin'), async (_req: Request, res: Response) => {
  try {
    return sendSuccess(res, 200, await getAcademySettings());
  } catch (error) {
    return handleError(res, error);
  }
});

router.patch('/', authenticate, authorizeRole('admin'), async (req: Request, res: Response) => {
  try {
    return sendSuccess(
      res,
      200,
      await updateAcademySettings(
        {
          faqChatPrompt: typeof req.body?.faqChatPrompt === 'string' ? req.body.faqChatPrompt : undefined,
          courseAdvisorPrompt:
            typeof req.body?.courseAdvisorPrompt === 'string' ? req.body.courseAdvisorPrompt : undefined,
        },
        req.user!.id
      )
    );
  } catch (error) {
    return handleError(res, error);
  }
});

export default router;
