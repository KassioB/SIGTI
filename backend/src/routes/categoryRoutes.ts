import { Router } from 'express';
import { createCategory, getCategories, updateCategory } from '../controllers/categoryController.js';
import { authorize } from '../middlewares/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { createCategorySchema, updateCategorySchema } from '../schemas/lookups.js';

const router = Router();

// Qualquer usuário cadastra pelo formulário de chamado; editar e inativar é da tela de cadastros (ADMIN)
router.post('/', validate(createCategorySchema), createCategory);
router.get('/', getCategories);
router.put('/:id', authorize('ADMIN'), validate(updateCategorySchema), updateCategory);

export default router;
