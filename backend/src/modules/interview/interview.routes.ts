import { Router } from 'express';
import { createInterviewController } from './interview.controller';
import type { InterviewService } from './interview.service';

export function createInterviewRouter(interviewService: InterviewService): Router {
  const router = Router();
  const controller = createInterviewController(interviewService);

  router.post('/questions', controller.generateQuestions);
  router.post('/evaluate', controller.evaluateAnswers);

  return router;
}
