import { Router } from 'express';
import { getPublicFaqs } from './faqs.controller';

const router = Router();

router.get('/', getPublicFaqs);

export default router;
