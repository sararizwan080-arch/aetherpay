import { Request, Response } from 'express';
import { ReconciliationService } from '../services/reconciliationService';

const reconService = new ReconciliationService();

export class ReconciliationController {

    // Trigger a simulation run (Demo feature)
    async runSimulation(req: Request, res: Response) {
        try {
            const { merchantId } = req.body;
            const date = new Date();

            // 1. Generate Settlement Batches from recent transactions
            // We'll hardcode a known PSP ID for the demo if not provided, or fetch one
            // Ideally we iterate all PSPs.
            // For MVP: we just acknowledge the run.

            // Simulating Bank Feed arrival
            const bankFeeds = await reconService.simulateBankFeed(merchantId, date);

            // Run Matching Logic
            const results = await reconService.runReconciliationEngine(merchantId);

            res.json({
                message: "Reconciliation Run Complete",
                newBankFeeds: bankFeeds.length,
                matchesFound: results.matchesFound
            });

        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    async getStats(req: Request, res: Response) {
        // TODO: Implement stats retrieval
        res.json({ status: "ok" });
    }
}
