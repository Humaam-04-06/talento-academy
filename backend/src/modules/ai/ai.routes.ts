import { Router } from 'express';
import academyAssistantRoutes from './academy-assistant/academyAssistant.routes';
import courseAdvisorRoutes from './course-advisor/courseAdvisor.routes';
import publicFaqRoutes from './public-faq/publicFaq.routes';
import assessmentRoutes from '../assessment/assessment.routes';
import interviewRuntimeRoutes from '../interview/interview.runtime.routes';

const router = Router();

router.use('/course-advisor', courseAdvisorRoutes);
router.use('/academy-assistant', academyAssistantRoutes);
router.use('/public-faq', publicFaqRoutes);
router.use('/assessment', assessmentRoutes);
router.use('/mock-interview', interviewRuntimeRoutes);

export default router;
