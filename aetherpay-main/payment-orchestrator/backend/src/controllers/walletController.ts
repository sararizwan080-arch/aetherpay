import { Response, NextFunction, Request } from 'express';
import { walletService } from '../services/walletService';
import { BadRequestError, UnauthorizedError, NotFoundError } from '../utils/ApplicationError';

export class WalletController {
    /**
     * Get current wallet balance and billing details
     */
    async getWallet(req: Request, res: Response, next: NextFunction) {
        try {
            const merchantId = req.authenticatedMerchantId;
            if (!merchantId) throw new UnauthorizedError("Merchant ID missing");

            const wallet = await walletService.getBalance(merchantId) as any;
            if (!wallet) throw new NotFoundError("Wallet not found");

            res.json({
                success: true,
                data: {
                    balance: wallet.creditBalance.toNumber(),
                    billingModel: wallet.billingModel,
                    costPerTxn: wallet.costPerTxn.toNumber(),
                    currency: 'USD',
                    logs: wallet.walletLogs.map((log: any) => ({
                        id: log.id,
                        type: log.type,
                        amount: log.amount.toNumber(),
                        description: log.description,
                        date: log.createdAt
                    }))
                }
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Manual Top-Up (Simulation for now, later replaced by Stripe Webhook)
     */
    async topUp(req: Request, res: Response, next: NextFunction) {
        try {
            const merchantId = req.authenticatedMerchantId;
            const { amount, idempotencyKey } = req.body;

            if (!amount || amount <= 0) {
                throw new BadRequestError("Invalid amount");
            }

            if (!merchantId) {
                throw new UnauthorizedError("Unauthorized: Merchant ID missing");
            }

            // Use idempotency key if provided, otherwise generate one
            const reference = idempotencyKey || `TOPUP_${Date.now()}`;

            // Service handles idempotency internally via (merchantId, reference) check
            const result = await walletService.addCredits(
                merchantId,
                amount,
                reference,
                "Manual Top-Up"
            );

            res.json({
                success: true,
                data: {
                    balance: (result as any).creditBalance.toNumber(),
                    added: amount
                }
            });
        } catch (error) {
            next(error);
        }
    }
}

export const walletController = new WalletController();
