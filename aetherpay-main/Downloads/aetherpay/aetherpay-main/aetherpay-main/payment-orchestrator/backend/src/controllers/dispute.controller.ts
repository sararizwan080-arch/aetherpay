/**
 * Dispute Controller
 * 
 * Handles HTTP requests for dispute management endpoints.
 * Delegates business logic to DisputeService.
 */
import { Request, Response, NextFunction } from 'express';
import { disputeService, PaginationOptions } from '../services/disputeService';
import { NotFoundError, UnauthorizedError, BadRequestError } from '../utils/ApplicationError';

// Request type is globally extended in src/types/express.d.ts

export class DisputeController {

    /**
     * Generate evidence package for a dispute
     * POST /disputes/:id/evidence
     */
    async generateEvidence(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const merchantId = req.authenticatedMerchantId;

            if (!merchantId) {
                throw new UnauthorizedError('Authentication required');
            }

            const evidence = await disputeService.generateEvidence(id, merchantId);

            res.json({
                success: true,
                message: 'Evidence Package Generated',
                data: evidence
            });
        } catch (error) {
            next(error); // Delegate to error handler middleware
        }
    }

    /**
     * List disputes for authenticated merchant
     * GET /disputes
     */
    async list(req: Request, res: Response, next: NextFunction) {
        try {
            // SECURITY: merchantId MUST come from authenticated context only, never URL params
            const merchantId = req.authenticatedMerchantId;

            if (!merchantId) {
                throw new UnauthorizedError('Authentication required');
            }

            const options: PaginationOptions = {
                page: parseInt(req.query.page as string) || 1,
                limit: parseInt(req.query.limit as string) || 50
            };

            const result = await disputeService.listDisputes(merchantId, options);

            res.json({
                success: true,
                ...result
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Get single dispute
     * GET /disputes/:id
     */
    async getDispute(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const merchantId = req.authenticatedMerchantId;

            if (!merchantId) {
                throw new UnauthorizedError('Authentication required');
            }

            const dispute = await disputeService.getDispute(id, merchantId);

            res.json({
                success: true,
                data: dispute
            });
        } catch (error) {
            next(error);
        }
    }
}

// Export singleton instance
export const disputeController = new DisputeController();
