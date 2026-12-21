import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { memoryInterviewStore } from '../ai/shared/memoryStores';
import { createInterviewRouter } from './interview.routes';
import { createInterviewService } from './interview.service';

const router = Router();
const interviewService = createInterviewService(memoryInterviewStore);

router.use(authenticate, authorizeRole('student'));
router.use(createInterviewRouter(interviewService));

export default router;
