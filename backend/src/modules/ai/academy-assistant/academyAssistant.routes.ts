import { Router } from 'express';
import { postAcademyAssistant } from './academyAssistant.controller';

const router = Router();

router.post('/', postAcademyAssistant);

export default router;
