import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  createWorkshopHandler,
  archiveWorkshopHandler,
  closeWorkshopHandler,
  deleteWorkshopHandler,
  getAdminWorkshops,
  getPublicWorkshops,
  getWorkshopHandler,
  publishWorkshopHandler,
  updateWorkshopHandler,
} from './workshops.controller';

const router = Router();

// Public list of published workshops
router.get('/', getPublicWorkshops);
router.get('/public', getPublicWorkshops);

// Admin-only CRUD (keep /admin before /:workshopId)
router.get('/admin', authenticate, authorizeRole('admin'), getAdminWorkshops);
router.get('/:workshopId', authenticate, authorizeRole('admin'), getWorkshopHandler);
router.post('/', authenticate, authorizeRole('admin'), createWorkshopHandler);
router.patch('/:workshopId', authenticate, authorizeRole('admin'), updateWorkshopHandler);
router.patch('/:workshopId/publish', authenticate, authorizeRole('admin'), publishWorkshopHandler);
router.patch('/:workshopId/close', authenticate, authorizeRole('admin'), closeWorkshopHandler);
router.patch('/:workshopId/archive', authenticate, authorizeRole('admin'), archiveWorkshopHandler);
router.delete('/:workshopId', authenticate, authorizeRole('admin'), deleteWorkshopHandler);

export default router;
