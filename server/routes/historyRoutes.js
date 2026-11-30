import express from 'express';
import { getDeployments, getDashboardStats } from '../controllers/historyController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticate, getDeployments);
router.get('/stats', authenticate, getDashboardStats);

export default router;
