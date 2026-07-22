import { IPaymentAdapter } from './types';
import { StripeAdapter } from './StripeAdapter';
import { PaypalAdapter } from './PaypalAdapter';
import { logger } from '../../utils/logger';

export class AdapterFactory {
    static getAdapter(pspId: string, credentials: any): IPaymentAdapter {
        switch (pspId.toLowerCase()) {
            case 'stripe':
                if (!credentials.apiKey) {
                    throw new Error('Stripe API Key missing in credentials');
                }
                return new StripeAdapter(credentials.apiKey);

            case 'mollie':
                if (!credentials.api_key) throw new Error('Mollie API Key missing');
                return new MollieAdapter(credentials);

            case 'dlocal':
                if (!credentials.x_login || !credentials.secret_key) throw new Error('dLocal credentials incomplete');
                return new DLocalAdapter(credentials);

            // Add other adapters here as they are refactored
            case 'paypal':
                return new PaypalAdapter(credentials);

            default:
                logger.error(`[AdapterFactory] Unsupported PSP: ${pspId}`);
                throw new Error(`Unsupported PSP: ${pspId}`);
        }
    }
}

import { MollieAdapter } from './MollieAdapter';
import { DLocalAdapter } from './DLocalAdapter';
