import { Router } from 'express';
import { postCourseAdvisor, postCourseAdvisorStream } from './courseAdvisor.controller';

const router = Router();

router.post('/stream', postCourseAdvisorStream);
router.post('/', postCourseAdvisor);

export default router;
