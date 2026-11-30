import express from 'express';
import { register, login, getMe, listUsers, updateUserRole, deleteUser } from '../controllers/authController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);

// Admin-only user management
router.get('/users', authenticate, requireRole('admin'), listUsers);
router.put('/users/:id/role', authenticate, requireRole('admin'), updateUserRole);
router.delete('/users/:id', authenticate, requireRole('admin'), deleteUser);

export default router;
