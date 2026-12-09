import { Router } from 'express';
import { createRequester, getRequesters, updateRequester } from '../controllers/requesterController.js';
import { authorize } from '../middlewares/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { createRequesterSchema, updateRequesterSchema } from '../schemas/lookups.js';

const router = Router();

// Qualquer usuário cadastra pelo formulário de chamado; editar e inativar é da tela de cadastros (ADMIN)
router.post('/', validate(createRequesterSchema), createRequester);
router.get('/', getRequesters);
router.put('/:id', authorize('ADMIN'), validate(updateRequesterSchema), updateRequester);

export default router;
