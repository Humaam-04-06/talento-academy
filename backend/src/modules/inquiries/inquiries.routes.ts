import { Router } from 'express';
import { getInquiries, submitInquiry } from './inquiries.controller';

const router = Router();

router.post('/', submitInquiry);
router.get('/', getInquiries);

export default router;
