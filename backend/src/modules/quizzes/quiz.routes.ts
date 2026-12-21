import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { getQuiz, getQuizzes, patchQuiz, postQuiz, postQuizSubmit } from './quiz.controller';

const router = Router();

router.get('/', authenticate, getQuizzes);
router.post('/', authenticate, authorizeRole('teacher'), postQuiz);
router.get('/:quizId', authenticate, getQuiz);
router.patch('/:quizId', authenticate, authorizeRole('teacher'), patchQuiz);
router.post('/:quizId/submit', authenticate, authorizeRole('student'), postQuizSubmit);

export default router;
