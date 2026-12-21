import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import { getInquiries, submitInquiry } from './inquiries.controller';

const router = Router();

// Public contact/inquiry submission
router.post('/', submitInquiry);

// Admin-only read access to submitted inquiries
router.get('/', authenticate, authorizeRole('admin'), getInquiries);

export default router;
