import { Router } from 'express';
import { createEquipment, getEquipments, updateEquipment } from '../controllers/equipmentController.js';
import { authorize } from '../middlewares/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { createEquipmentSchema, updateEquipmentSchema } from '../schemas/lookups.js';

const router = Router();

// Qualquer usuário cadastra pelo formulário de chamado; editar e inativar é da tela de cadastros (ADMIN)
router.post('/', validate(createEquipmentSchema), createEquipment);
router.get('/', getEquipments);
router.put('/:id', authorize('ADMIN'), validate(updateEquipmentSchema), updateEquipment);

export default router;
