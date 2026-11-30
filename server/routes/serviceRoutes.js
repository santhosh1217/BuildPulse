import express from 'express';
import {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  toggleService
} from '../controllers/serviceController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticate, getServices);
router.get('/:id', authenticate, getServiceById);
router.post('/', authenticate, requireRole('admin'), createService);
router.put('/:id', authenticate, requireRole('admin'), updateService);
router.delete('/:id', authenticate, requireRole('admin'), deleteService);
router.patch('/:id/toggle', authenticate, requireRole('admin'), toggleService);

export default router;
