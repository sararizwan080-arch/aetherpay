import { Router } from 'express';
import { PaymentLinkController } from '../controllers/paymentLink.controller';

const router = Router();
const controller = new PaymentLinkController();

// Create new link
router.post('/', controller.create.bind(controller));

// Get public link details
router.get('/:slug', controller.getBySlug.bind(controller));

// List merchant links
router.get('/merchant/:merchantId', controller.list.bind(controller));

export default router;
