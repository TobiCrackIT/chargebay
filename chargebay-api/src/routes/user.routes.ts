import { Router } from 'express';
import { userController } from '../controllers/index.js';
import { requireAuth, requireAdminAuth, validateBody } from '../middleware/index.js';
import { updateUserSchema } from '../validators/index.js';

const router = Router();

// Admin routes
router.get('/', requireAdminAuth, userController.getAllUsers);
router.get('/:id', requireAdminAuth, userController.getUser);
router.patch('/:id', requireAuth, validateBody(updateUserSchema), userController.updateUser);
router.delete('/:id', requireAdminAuth, userController.deleteUser);

export default router;
