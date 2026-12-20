import { Router } from 'express';
import { postCourseAdvisor } from './courseAdvisor.controller';

const router = Router();

router.post('/', postCourseAdvisor);

export default router;
