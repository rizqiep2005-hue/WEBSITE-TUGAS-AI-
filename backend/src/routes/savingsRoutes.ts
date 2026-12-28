import { Router } from 'express';
import {
  listSavingsTargets,
  createSavingsTarget,
  updateSavingsTarget,
  deleteSavingsTarget,
  addSavingsLog,
  deleteSavingsLog,
} from '../controllers/savingsController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.use(requireAuth);
router.get('/', listSavingsTargets);
router.post('/', createSavingsTarget);
router.put('/:id', updateSavingsTarget);
router.delete('/:id', deleteSavingsTarget);
router.post('/:id/logs', addSavingsLog);
router.delete('/logs/:logId', deleteSavingsLog);

export default router;
