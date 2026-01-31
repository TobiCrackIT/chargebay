import { Router } from 'express';
import { bookingController } from '../controllers/index.js';
import { requireAuth, requireAdminAuth, validateBody, validateQuery } from '../middleware/index.js';
import { createBookingSchema, availabilityQuerySchema } from '../validators/index.js';

const router = Router();

// User routes
router.get('/availability', requireAuth, validateQuery(availabilityQuerySchema), bookingController.availability);
router.get('/me', requireAuth, bookingController.myBookings);
router.post('/', requireAuth, validateBody(createBookingSchema), bookingController.create);
router.delete('/:id', requireAuth, bookingController.cancel);

// Admin routes
router.get('/', requireAdminAuth, bookingController.listAll);

export default router;
