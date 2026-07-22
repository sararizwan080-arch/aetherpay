import { IPaymentAdapter } from './types';
import { StripeAdapter } from './StripeAdapter';
import { PaypalAdapter } from './PaypalAdapter';
import { MollieAdapter } from './MollieAdapter';
import { DLocalAdapter } from './DLocalAdapter';
import { logger } from '../../utils/logger';

export interface PSPCredentials {
    [key: string]: string | undefined;
}

export class AdapterFactory {
    static getAdapter(pspId: string, credentials: PSPCredentials): IPaymentAdapter {
        switch (pspId.toLowerCase()) {
            case 'stripe': {
                const apiKey = credentials.apiKey || credentials.api_key;
                if (!apiKey) {
                    throw new Error('Stripe API Key missing in credentials');
                }
                return new StripeAdapter(apiKey);
            }

            case 'mollie': {
                const apiKey = credentials.api_key;
                if (!apiKey) throw new Error('Mollie API Key missing');
                return new MollieAdapter({
                    api_key: apiKey,
                    profile_id: credentials.profile_id
                });
            }

            case 'dlocal': {
                const xLogin = credentials.x_login;
                const xTransKey = credentials.x_trans_key;
                const secretKey = credentials.secret_key;
                if (!xLogin || !xTransKey || !secretKey) {
                    throw new Error('dLocal credentials incomplete');
                }
                return new DLocalAdapter({
                    x_login: xLogin,
                    x_trans_key: xTransKey,
                    secret_key: secretKey
                });
            }

            case 'paypal': {
                const clientId = credentials.client_id;
                const secretKey = credentials.secret_key;
                if (!clientId || !secretKey) {
                    throw new Error('PayPal credentials incomplete');
                }
                return new PaypalAdapter({
                    client_id: clientId,
                    secret_key: secretKey
                });
            }

            default:
                logger.error(`[AdapterFactory] Unsupported PSP: ${pspId}`);
                throw new Error(`Unsupported PSP: ${pspId}`);
        }
    }
}
