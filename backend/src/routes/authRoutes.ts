import { Router } from 'express';
import { login, logout, register, demoStatus, demoLogin } from '../controllers/authController.js';
import { authMiddleware, authorize } from '../middlewares/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { demoLoginSchema } from '../schemas/auth.js';

const router = Router();

// Rota pública — login
router.post('/login', login);
router.post('/logout', logout);

// Rotas públicas — acesso de demonstração (desligado sem DEMO_LOGIN=true)
router.get('/demo', demoStatus);
router.post('/demo', validate(demoLoginSchema), demoLogin);

// Rota protegida — apenas ADMIN pode registrar novos usuários
router.post('/register', authMiddleware, authorize('ADMIN'), register);

export default router;
