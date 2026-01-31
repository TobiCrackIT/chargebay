import { Router } from 'express';
import { bayController } from '../controllers/index.js';
import { requireAuth, requireAdminAuth, validateBody } from '../middleware/index.js';
import { createBaySchema, updateBaySchema, setOperatingHoursSchema } from '../validators/index.js';

const router = Router();

// Public routes (for authenticated users)
router.get('/', requireAuth, bayController.getAllBays);
router.get('/:id', requireAuth, bayController.getBay);
router.get('/:id/hours', requireAuth, bayController.getOperatingHours);

// Admin routes
router.post('/', requireAdminAuth, validateBody(createBaySchema), bayController.createBay);
router.patch('/:id', requireAdminAuth, validateBody(updateBaySchema), bayController.updateBay);
router.delete('/:id', requireAdminAuth, bayController.deleteBay);
router.put('/:id/hours', requireAdminAuth, validateBody(setOperatingHoursSchema), bayController.setOperatingHours);

export default router;
