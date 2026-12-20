import { Router } from 'express';
import { postPublicFaq } from './publicFaq.controller';

const router = Router();

router.post('/', postPublicFaq);

export default router;
