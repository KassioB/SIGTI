import { Router } from 'express';
import { login, logout, register } from '../controllers/authController.js';
import { authMiddleware, authorize } from '../middlewares/authMiddleware.js';

const router = Router();

// Rota pública — login
router.post('/login', login);
router.post('/logout', logout);

// Rota protegida — apenas ADMIN pode registrar novos usuários
router.post('/register', authMiddleware, authorize('ADMIN'), register);

export default router;
