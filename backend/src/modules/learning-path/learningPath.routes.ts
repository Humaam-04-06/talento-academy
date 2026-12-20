import { Router } from 'express';
import { generateLearningPath } from './learningPath.controller';

const router = Router();

router.post('/', generateLearningPath);

export default router;
