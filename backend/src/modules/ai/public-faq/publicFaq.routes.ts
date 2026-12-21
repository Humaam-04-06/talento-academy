import { Router } from 'express';
import { postPublicFaq, postPublicFaqStream } from './publicFaq.controller';

const router = Router();

router.post('/stream', postPublicFaqStream);
router.post('/', postPublicFaq);

export default router;
