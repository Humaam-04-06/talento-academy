import { Router } from 'express';
import { getPublicMentors } from './mentors.controller';

const router = Router();

router.get('/', getPublicMentors);

export default router;
