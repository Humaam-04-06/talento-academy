import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  createBatchHandler,
  getBatchHandler,
  listBatchesHandler,
  updateBatchHandler,
} from './batch.controller';

const router = Router();

router.use(authenticate, authorizeRole('admin'));

router.get('/', listBatchesHandler);
router.get('/:batchId', getBatchHandler);
router.post('/', createBatchHandler);
router.patch('/:batchId', updateBatchHandler);

export default router;
