import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRole } from '../../middleware/authorizeRole';
import {
  acceptTeacherInviteHandler,
  inviteTeacherHandler,
  login,
  previewTeacherInviteHandler,
  register,
} from './auth.controller';

const router = Router();

router.post('/register', register);
router.post('/login', login);

// Teacher invitation flow (Admin invites -> one-time expiring token -> Teacher sets own password)
router.post(
  '/teachers/invite',
  authenticate,
  authorizeRole('admin'),
  inviteTeacherHandler
);
router.get('/teachers/invite', previewTeacherInviteHandler);
router.post('/teachers/accept-invite', acceptTeacherInviteHandler);

export default router;
