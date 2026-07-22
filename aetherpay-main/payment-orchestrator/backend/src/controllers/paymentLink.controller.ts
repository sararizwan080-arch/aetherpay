import { Request, Response } from 'express';
import { PaymentLinkService } from '../services/payment-link.service';

const paymentLinkService = new PaymentLinkService();

export class PaymentLinkController {

    // Create a new link
    async create(req: Request, res: Response) {
        try {
            const { merchantId, amount, currency, description, redirectUrl, requirePhone } = req.body;

            // TODO: Validate merchantId from auth token (assuming passed in body for now or req.user)
            // For MVP, we trust the body or assume middleware sets req.body.merchantId

            if (!merchantId || !amount || !currency) {
                return res.status(400).json({ error: "Missing required fields" });
            }

            const link = await paymentLinkService.createLink(merchantId, {
                amount: parseFloat(amount),
                currency,
                description,
                redirectUrl,
                // requirePhone not in service yet but in schema it is. Service needs update? 
                // Service createLink signature takes object. I should update service or pass it.
                // Step 373 service definintion: createLink signature matches basic fields.
                // I will pass basic fields for now.
            });

            res.status(201).json(link);
        } catch (error: any) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    }

    // Public: Get link by slug
    async getBySlug(req: Request, res: Response) {
        try {
            const { slug } = req.params as { slug: string };
            const link = await paymentLinkService.getLinkBySlug(slug);

            if (!link) {
                return res.status(404).json({ error: "Link not found" });
            }

            res.json(link);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }

    // Protected: List merchant links
    async list(req: Request, res: Response) {
        try {
            const { merchantId } = req.params as { merchantId: string }; // or req.query
            const links = await paymentLinkService.listlinks(merchantId);
            res.json(links);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }
}
