import { Router } from 'express';
import { DisputeController } from '../controllers/dispute.controller';

const router = Router();
const controller = new DisputeController();

router.post('/:id/generate-evidence', controller.generateEvidence.bind(controller));
router.get('/merchant/:merchantId', controller.list.bind(controller));

export default router;
