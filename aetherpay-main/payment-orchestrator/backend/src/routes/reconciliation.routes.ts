import { Router } from 'express';
import { ReconciliationController } from '../controllers/reconciliation.controller';

const router = Router();
const controller = new ReconciliationController();

router.post('/simulate', controller.runSimulation.bind(controller));
router.get('/stats', controller.getStats.bind(controller));

export default router;
