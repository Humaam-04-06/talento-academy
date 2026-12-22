import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { getQuiz, getQuizzes, patchQuiz, postQuiz, postQuizSubmit, postQuizStart, patchQuizAnswers, getMyQuizResult, postFinalizeQuiz } from './quiz.controller';

const router = Router();

router.get('/', authenticate, getQuizzes);
router.post('/', authenticate, authorizeRole('teacher'), postQuiz);
router.get('/:quizId', authenticate, getQuiz);
router.patch('/:quizId', authenticate, authorizeRole('teacher'), patchQuiz);
router.post('/:quizId/submit', authenticate, authorizeRole('student'), postQuizSubmit);
router.post('/:quizId/start', authenticate, authorizeRole('student'), postQuizStart);
router.patch('/:quizId/answers', authenticate, authorizeRole('student'), patchQuizAnswers);
router.get('/:quizId/results/me', authenticate, authorizeRole('student'), getMyQuizResult);
router.post('/attempts/:attemptId/finalize', authenticate, authorizeRole('teacher'), postFinalizeQuiz);

export default router;
