import { Router } from 'express';
import { getPublicWorkshops } from './workshops.controller';

const router = Router();

router.get('/', getPublicWorkshops);

export default router;
