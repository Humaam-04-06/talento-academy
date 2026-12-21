import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { generateLearningPath } from './learningPath.controller';

const router = Router();

router.post('/', authenticate, authorizeRole('student'), generateLearningPath);

export default router;
