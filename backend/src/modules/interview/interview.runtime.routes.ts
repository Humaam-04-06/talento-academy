import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { memoryInterviewStore } from '../ai/shared/memoryStores';
import { createInterviewRouter } from './interview.routes';
import { createInterviewService } from './interview.service';
import {
  getInterviewSessionHandler,
  listInterviewSessionsHandler,
  startInterviewSessionHandler,
  submitInterviewTurnHandler,
} from './interview.session.controller';

const router = Router();
const interviewService = createInterviewService(memoryInterviewStore);

router.use(authenticate, authorizeRole('student'));
router.post('/sessions', startInterviewSessionHandler);
router.get('/sessions', listInterviewSessionsHandler);
router.get('/sessions/:sessionId', getInterviewSessionHandler);
router.post('/sessions/:sessionId/turns', submitInterviewTurnHandler);
router.use(createInterviewRouter(interviewService));

export default router;
