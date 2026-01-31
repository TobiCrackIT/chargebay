import { Router } from 'express';
import { authController } from '../controllers/index.js';
import { requireAuth, requireAdminAuth, validateBody } from '../middleware/index.js';
import { loginSchema, registerSchema, inviteSchema } from '../validators/index.js';

const router = Router();

// Public routes
router.post('/login', validateBody(loginSchema), authController.login);
router.post('/register', validateBody(registerSchema), authController.register);
router.get('/invite/:token', authController.validateInvitation);

// Protected routes
router.get('/me', requireAuth, authController.getMe);
router.post('/invite', requireAdminAuth, validateBody(inviteSchema), authController.invite);

export default router;
