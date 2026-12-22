import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  getCourseModules,
  getMyQuizResult,
  getQuiz,
  getQuizResults,
  getQuizzes,
  patchQuiz,
  patchQuizAnswers,
  postFinalizeQuiz,
  postQuiz,
  postQuizCancel,
  postQuizStart,
  postQuizSubmit,
  postQuizWarning,
} from './quiz.controller';

const router = Router();

router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

router.get('/', authenticate, getQuizzes);
router.post('/', authenticate, authorizeRole('teacher'), postQuiz);
router.get('/results', authenticate, authorizeRole('teacher'), getQuizResults);
router.get('/modules/:courseId', authenticate, authorizeRole('teacher'), getCourseModules);
router.get('/:quizId', authenticate, getQuiz);
router.patch('/:quizId', authenticate, authorizeRole('teacher'), patchQuiz);
router.post('/:quizId/start', authenticate, authorizeRole('student'), postQuizStart);
router.post('/:quizId/warning', authenticate, authorizeRole('student'), postQuizWarning);
router.post('/:quizId/cancel', authenticate, authorizeRole('student'), postQuizCancel);
router.post('/:quizId/submit', authenticate, authorizeRole('student'), postQuizSubmit);
router.patch('/:quizId/answers', authenticate, authorizeRole('student'), patchQuizAnswers);
router.get('/:quizId/results/me', authenticate, authorizeRole('student'), getMyQuizResult);
router.post('/attempts/:attemptId/finalize', authenticate, authorizeRole('teacher'), postFinalizeQuiz);

export default router;
