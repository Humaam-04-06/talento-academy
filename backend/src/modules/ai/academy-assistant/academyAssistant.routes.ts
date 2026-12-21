import { Router } from 'express';
import { postAcademyAssistant, postAcademyAssistantStream } from './academyAssistant.controller';

const router = Router();

router.post('/stream', postAcademyAssistantStream);
router.post('/', postAcademyAssistant);

export default router;
