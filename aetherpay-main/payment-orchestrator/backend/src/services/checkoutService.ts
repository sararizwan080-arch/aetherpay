/**
 * White-Label Checkout Service
 * 
 * Provides:
 * - Hosted checkout page generation
 * - Merchant branding configuration
 * - Embeddable widget generator
 * 
 * @module services/checkoutService
 */
import prisma from '../config/db';
import { PrismaClient, Prisma } from '@repo/database';
import { logger } from '../utils/logger';
import { BadRequestError, NotFoundError } from '../utils/ApplicationError';
import { currencyService } from './currencyService';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface CheckoutSession {
    id: string;
    merchantId: string;
    amount: number;
    currency: string;
    status: 'pending' | 'completed' | 'expired' | 'cancelled';
    successUrl: string;
    cancelUrl: string;
    expiresAt: Date;
    metadata?: Record<string, string>;
    customerId?: string;
    lineItems?: LineItem[];
}

export interface LineItem {
    name: string;
    description?: string;
    quantity: number;
    unitPrice: number;
    currency: string;
    imageUrl?: string;
}

export interface MerchantBranding {
    logoUrl?: string;
    primaryColor: string;
    backgroundColor: string;
    fontFamily: string;
    buttonStyle: 'rounded' | 'square' | 'pill';
    displayName: string;
    supportEmail?: string;
    supportPhone?: string;
    termsUrl?: string;
    privacyUrl?: string;
}

export interface CreateSessionRequest {
    merchantId: string;
    amount: number;
    currency: string;
    successUrl: string;
    cancelUrl: string;
    expiresInMinutes?: number;
    metadata?: Record<string, string>;
    customerId?: string;
    lineItems?: LineItem[];
}

export interface WidgetConfig {
    merchantId: string;
    style: 'modal' | 'inline' | 'redirect';
    theme: 'light' | 'dark' | 'auto';
    locale: string;
    paymentMethods: string[];
}

// ============================================================================
// DEFAULT BRANDING
// ============================================================================

const DEFAULT_BRANDING: MerchantBranding = {
    primaryColor: '#6366f1',
    backgroundColor: '#ffffff',
    fontFamily: 'Inter, system-ui, sans-serif',
    buttonStyle: 'rounded',
    displayName: 'AetherPay Checkout'
};

// ============================================================================
// CHECKOUT SERVICE
// ============================================================================

export const checkoutService = {
    // ========================================================================
    // SESSIONS
    // ========================================================================

    async createSession(request: CreateSessionRequest): Promise<CheckoutSession> {
        logger.info('[Checkout] Creating session', {
            merchantId: request.merchantId,
            amount: request.amount
        });

        const expiresAt = new Date(Date.now() + (request.expiresInMinutes || 30) * 60 * 1000);

        const session = await prisma.checkoutSession.create({
            data: {
                merchantId: request.merchantId,
                amount: request.amount,
                currency: request.currency,
                status: 'pending',
                successUrl: request.successUrl,
                cancelUrl: request.cancelUrl,
                expiresAt,
                metadata: request.metadata ?? Prisma.JsonNull,
                customerId: request.customerId,
                lineItems: (request.lineItems as any) ?? Prisma.JsonNull
            }
        });

        return this.mapSession(session);
    },

    async getSession(sessionId: string): Promise<CheckoutSession> {
        const session = await prisma.checkoutSession.findUnique({
            where: { id: sessionId }
        });

        if (!session) throw new NotFoundError('Session not found');

        return this.mapSession(session);
    },

    async expireSession(sessionId: string): Promise<boolean> {
        await prisma.checkoutSession.update({
            where: { id: sessionId },
            data: { status: 'expired' }
        });
        return true;
    },

    async completeSession(sessionId: string, transactionId: string): Promise<CheckoutSession> {
        const session = await prisma.checkoutSession.update({
            where: { id: sessionId },
            data: {
                status: 'completed',
                transactionId,
                completedAt: new Date()
            }
        });

        return this.mapSession(session);
    },

    // ========================================================================
    // HOSTED CHECKOUT PAGE
    // ========================================================================

    async generateCheckoutPage(sessionId: string): Promise<string> {
        const session = await this.getSession(sessionId);
        const branding = await this.getMerchantBranding(session.merchantId);
        const currencyConfig = await currencyService.getMerchantConfig(session.merchantId);

        const formattedAmount = currencyService.formatAmount(session.amount, session.currency);

        // Generate hosted checkout HTML
        const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Checkout - ${branding.displayName}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: ${branding.primaryColor};
            --bg: ${branding.backgroundColor};
            --font: ${branding.fontFamily};
        }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: var(--font);
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .checkout-container {
            background: var(--bg);
            border-radius: 16px;
            box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
            max-width: 480px;
            width: 100%;
            margin: 20px;
        }
        .header {
            padding: 24px;
            border-bottom: 1px solid #e5e7eb;
        }
        .logo { height: 40px; margin-bottom: 16px; }
        .amount {
            font-size: 2.5rem;
            font-weight: 600;
            color: #111827;
        }
        .form-section {
            padding: 24px;
        }
        .input-group {
            margin-bottom: 16px;
        }
        label {
            display: block;
            font-size: 14px;
            font-weight: 500;
            color: #374151;
            margin-bottom: 6px;
        }
        input {
            width: 100%;
            padding: 12px 16px;
            border: 1px solid #d1d5db;
            border-radius: ${branding.buttonStyle === 'pill' ? '9999px' : branding.buttonStyle === 'square' ? '4px' : '8px'};
            font-size: 16px;
            transition: border-color 0.2s;
        }
        input:focus {
            outline: none;
            border-color: var(--primary);
        }
        .card-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
        }
        .pay-button {
            width: 100%;
            padding: 16px;
            background: var(--primary);
            color: white;
            border: none;
            border-radius: ${branding.buttonStyle === 'pill' ? '9999px' : branding.buttonStyle === 'square' ? '4px' : '8px'};
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .pay-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 25px -5px rgba(99,102,241,0.4);
        }
        .footer {
            padding: 16px 24px;
            text-align: center;
            border-top: 1px solid #e5e7eb;
            font-size: 12px;
            color: #6b7280;
        }
        .secured { color: #10b981; }
    </style>
</head>
<body>
    <div class="checkout-container">
        <div class="header">
            ${branding.logoUrl ? `<img src="${branding.logoUrl}" class="logo" alt="${branding.displayName}">` : `<h2>${branding.displayName}</h2>`}
            <div class="amount">${formattedAmount}</div>
        </div>
        <form class="form-section" id="checkout-form">
            <div class="input-group">
                <label>Email</label>
                <input type="email" name="email" required placeholder="you@example.com">
            </div>
            <div class="input-group">
                <label>Card Number</label>
                <input type="text" name="cardNumber" required placeholder="4242 4242 4242 4242" maxlength="19">
            </div>
            <div class="card-row">
                <div class="input-group">
                    <label>Expiry</label>
                    <input type="text" name="expiry" required placeholder="MM/YY" maxlength="5">
                </div>
                <div class="input-group">
                    <label>CVC</label>
                    <input type="text" name="cvc" required placeholder="123" maxlength="4">
                </div>
            </div>
            <button type="submit" class="pay-button">Pay ${formattedAmount}</button>
        </form>
        <div class="footer">
            <span class="secured">🔒 Secured by AetherPay</span>
            ${branding.termsUrl ? ` | <a href="${branding.termsUrl}">Terms</a>` : ''}
            ${branding.privacyUrl ? ` | <a href="${branding.privacyUrl}">Privacy</a>` : ''}
        </div>
    </div>
    <script>
        document.getElementById('checkout-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const form = e.target;
            const button = form.querySelector('button');
            button.disabled = true;
            button.textContent = 'Processing...';
            
            // In production: Submit to AetherPay API
            try {
                const response = await fetch('/api/checkout/sessions/${sessionId}/pay', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: form.email.value,
                        cardNumber: form.cardNumber.value.replace(/\\s/g, ''),
                        expiry: form.expiry.value,
                        cvc: form.cvc.value
                    })
                });
                const result = await response.json();
                if (result.success) {
                    window.location.href = '${session.successUrl}';
                } else {
                    alert(result.error || 'Payment failed');
                    button.disabled = false;
                    button.textContent = 'Pay ${formattedAmount}';
                }
            } catch (err) {
                alert('Payment failed: ' + err.message);
                button.disabled = false;
                button.textContent = 'Pay ${formattedAmount}';
            }
        });
        
        // Card number formatting
        document.querySelector('input[name="cardNumber"]').addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\\D/g, '').replace(/(\\d{4})/g, '$1 ').trim();
        });
        
        // Expiry formatting
        document.querySelector('input[name="expiry"]').addEventListener('input', (e) => {
            let v = e.target.value.replace(/\\D/g, '');
            if (v.length >= 2) v = v.slice(0,2) + '/' + v.slice(2);
            e.target.value = v;
        });
    </script>
</body>
</html>`;

        return html;
    },

    // ========================================================================
    // BRANDING
    // ========================================================================

    async getMerchantBranding(merchantId: string): Promise<MerchantBranding> {
        const merchant = await prisma.merchant.findUnique({
            where: { id: merchantId },
            select: {
                brandName: true,
                logoUrl: true,
                primaryColor: true,
                accentColor: true,
                customDomain: true
            }
        });

        if (merchant) {
            return {
                ...DEFAULT_BRANDING,
                displayName: merchant.brandName || DEFAULT_BRANDING.displayName,
                logoUrl: merchant.logoUrl || undefined,
                primaryColor: merchant.primaryColor || DEFAULT_BRANDING.primaryColor,
                // Map other fields if needed, or stick to defaults if mapped fields are partial
            };
        }

        return DEFAULT_BRANDING;
    },

    async updateMerchantBranding(merchantId: string, branding: Partial<MerchantBranding>): Promise<MerchantBranding> {
        const existing = await this.getMerchantBranding(merchantId);
        const updated = { ...existing, ...branding };

        await prisma.merchant.update({
            where: { id: merchantId },
            data: {
                brandName: updated.displayName, // Map displayName to brandName
                logoUrl: updated.logoUrl,
                primaryColor: updated.primaryColor,
                // accentColor not in MerchantBranding interface but in Schema?
            }
        });

        logger.info('[Checkout] Branding updated', { merchantId });
        return updated;
    },

    // ========================================================================
    // EMBEDDABLE WIDGET
    // ========================================================================

    generateWidgetScript(config: WidgetConfig): string {
        return `
<!-- AetherPay Checkout Widget -->
<script src="https://checkout.aetherpay.io/v1/widget.js"></script>
<script>
    AetherPay.configure({
        merchantId: '${config.merchantId}',
        style: '${config.style}',
        theme: '${config.theme}',
        locale: '${config.locale}',
        paymentMethods: ${JSON.stringify(config.paymentMethods)}
    });
</script>
<aetherpay-checkout></aetherpay-checkout>
<!-- End AetherPay Widget -->`;
    },

    // ========================================================================
    // HELPERS
    // ========================================================================

    mapSession(s: Record<string, unknown>): CheckoutSession {
        return {
            id: s.id as string,
            merchantId: s.merchantId as string,
            amount: Number(s.amount),
            currency: s.currency as string,
            status: s.status as CheckoutSession['status'],
            successUrl: s.successUrl as string,
            cancelUrl: s.cancelUrl as string,
            expiresAt: s.expiresAt as Date,
            metadata: s.metadata ? (s.metadata as Record<string, string>) : undefined,
            customerId: s.customerId as string | undefined,
            lineItems: s.lineItems ? (s.lineItems as LineItem[]) : undefined
        };
    }
};

export default checkoutService;
