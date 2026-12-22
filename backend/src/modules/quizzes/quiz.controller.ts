import { Request, Response } from 'express';
import { AppError, sendError, sendSuccess } from '../../utils/apiResponse';
import {
  createTeacherQuiz,
  finalizeQuizResult,
  getPublishedQuizResult,
  getQuizForUser,
  listQuizzesForUser,
  saveStudentQuizAnswers,
  startStudentQuiz,
  submitStudentQuiz,
  updateTeacherQuiz,
} from './quiz.service';

function handleError(res: Response, error: unknown, label: string): Response {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.code);
  }
  console.error(`[quizzes.${label}] Unexpected error:`, error);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}

export async function getQuizzes(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await listQuizzesForUser(req.user!.id, req.user!.role));
  } catch (error) {
    return handleError(res, error, 'getQuizzes');
  }
}

export async function getQuiz(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await getQuizForUser(String(req.params.quizId), req.user!.id, req.user!.role));
  } catch (error) {
    return handleError(res, error, 'getQuiz');
  }
}

export async function postQuiz(req: Request, res: Response): Promise<Response> {
  try {
    const body = req.body ?? {};
    return sendSuccess(
      res,
      201,
      await createTeacherQuiz(req.user!.id, {
        courseId: String(body.courseId ?? ''),
        title: String(body.title ?? ''),
        description: typeof body.description === 'string' ? body.description : undefined,
        difficulty: body.difficulty,
        passingScorePercent: typeof body.passingScorePercent === 'number' ? body.passingScorePercent : undefined,
        isPublished: Boolean(body.isPublished),
        questions: Array.isArray(body.questions) ? body.questions : [],
      })
    );
  } catch (error) {
    return handleError(res, error, 'postQuiz');
  }
}

export async function patchQuiz(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(res, 200, await updateTeacherQuiz(req.user!.id, String(req.params.quizId), req.body ?? {}));
  } catch (error) {
    return handleError(res, error, 'patchQuiz');
  }
}

export async function postQuizSubmit(req: Request, res: Response): Promise<Response> {
  try {
    return sendSuccess(
      res,
      200,
      await submitStudentQuiz(req.user!.id, String(req.params.quizId), Array.isArray(req.body?.answers) ? req.body.answers : [])
    );
  } catch (error) {
    return handleError(res, error, 'postQuizSubmit');
  }
}

export async function postQuizStart(req: Request, res: Response): Promise<Response> {
  try { return sendSuccess(res, 201, await startStudentQuiz(req.user!.id, String(req.params.quizId))); }
  catch (error) { return handleError(res, error, 'startQuiz'); }
}

export async function patchQuizAnswers(req: Request, res: Response): Promise<Response> {
  try { return sendSuccess(res, 200, await saveStudentQuizAnswers(req.user!.id, String(req.params.quizId), Array.isArray(req.body?.answers) ? req.body.answers : [])); }
  catch (error) { return handleError(res, error, 'saveAnswers'); }
}

export async function getMyQuizResult(req: Request, res: Response): Promise<Response> {
  try { return sendSuccess(res, 200, await getPublishedQuizResult(req.user!.id, String(req.params.quizId))); }
  catch (error) { return handleError(res, error, 'getQuizResult'); }
}

export async function postFinalizeQuiz(req: Request, res: Response): Promise<Response> {
  try { return sendSuccess(res, 200, await finalizeQuizResult(req.user!.id, String(req.params.attemptId), Array.isArray(req.body?.grades) ? req.body.grades : [], typeof req.body?.feedback === 'string' ? req.body.feedback : '')); }
  catch (error) { return handleError(res, error, 'finalizeQuiz'); }
}
