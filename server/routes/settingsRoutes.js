import express from 'express';
import {
  getSettings,
  updateSettings,
  triggerManualCheck,
  testWebhook
} from '../controllers/settingsController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticate, requireRole('admin'), getSettings);
router.put('/', authenticate, requireRole('admin'), updateSettings);
router.post('/check-now', authenticate, requireRole('admin'), triggerManualCheck);
router.post('/test-webhook', authenticate, requireRole('admin'), testWebhook);

export default router;
