import { Router, Request, Response } from 'express';
import { walletController } from '../controllers/walletController';


const router = Router();

// In a real app, middleware like 'authenticateMerchant' would be here
// router.get('/', authenticateMerchant, walletController.getWallet);

router.get('/', (req: Request, res: Response, next) => walletController.getWallet(req, res, next));
router.post('/topup', (req: Request, res: Response, next) => walletController.topUp(req, res, next));

export default router;
