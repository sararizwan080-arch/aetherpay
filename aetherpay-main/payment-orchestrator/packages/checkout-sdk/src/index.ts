/**
 * AetherPay Checkout SDK
 * 
 * Universal drop-in payment UI for any website.
 * Supports cards, digital wallets, and alternative payment methods.
 */

export interface AetherPayCheckoutConfig {
    apiKey: string;
    amount: number;
    currency: string;
    merchantId?: string;
    customerId?: string;
    metadata?: Record<string, string>;
    theme?: 'light' | 'dark' | 'auto';
    locale?: string;
    onSuccess?: (result: PaymentResult) => void;
    onError?: (error: PaymentError) => void;
    onClose?: () => void;
    onReady?: () => void;
}

export interface PaymentResult {
    transactionId: string;
    status: 'success' | 'pending' | 'requires_action';
    amount: number;
    currency: string;
    paymentMethod: string;
    redirectUrl?: string;
}

export interface PaymentError {
    code: string;
    message: string;
    declineCode?: string;
}

export interface CardData {
    number: string;
    expMonth: string;
    expYear: string;
    cvc: string;
    name?: string;
}

class AetherPayCheckout {
    private config: AetherPayCheckoutConfig;
    private modal: HTMLDivElement | null = null;
    private iframe: HTMLIFrameElement | null = null;
    private baseUrl = 'https://js.aetherpay.io';

    constructor(config: AetherPayCheckoutConfig) {
        this.config = config;
        this.validateConfig();
    }

    private validateConfig(): void {
        if (!this.config.apiKey) {
            throw new Error('AetherPay: apiKey is required');
        }
        if (!this.config.amount || this.config.amount <= 0) {
            throw new Error('AetherPay: amount must be a positive number');
        }
        if (!this.config.currency) {
            throw new Error('AetherPay: currency is required');
        }
    }

    /**
     * Open the checkout modal
     */
    open(): void {
        if (this.modal) {
            return; // Already open
        }

        this.createModal();
        this.config.onReady?.();
    }

    /**
     * Close the checkout modal
     */
    close(): void {
        if (this.modal) {
            document.body.removeChild(this.modal);
            this.modal = null;
            this.iframe = null;
            this.config.onClose?.();
        }
    }

    /**
     * Create the checkout modal
     */
    private createModal(): void {
        // Create overlay
        this.modal = document.createElement('div');
        this.modal.id = 'aetherpay-checkout-modal';
        this.modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.6);
            backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 999999;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
        `;

        // Create container
        const container = document.createElement('div');
        container.style.cssText = `
            background: white;
            border-radius: 16px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            width: 100%;
            max-width: 420px;
            max-height: 90vh;
            overflow: hidden;
            animation: aetherpay-slide-up 0.3s ease-out;
        `;

        // Add animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes aetherpay-slide-up {
                from { opacity: 0; transform: translateY(20px); }
                to { opacity: 1; transform: translateY(0); }
            }
        `;
        document.head.appendChild(style);

        // Build checkout form
        container.innerHTML = this.buildCheckoutHTML();
        this.modal.appendChild(container);
        document.body.appendChild(this.modal);

        // Attach event listeners
        this.attachEventListeners(container);
    }

    /**
     * Build checkout HTML
     */
    private buildCheckoutHTML(): string {
        const formattedAmount = this.formatCurrency(this.config.amount, this.config.currency);
        const isDark = this.config.theme === 'dark';

        return `
            <div style="padding: 24px;">
                <!-- Header -->
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px;">
                    <div>
                        <div style="font-size: 14px; color: #6b7280;">Pay</div>
                        <div style="font-size: 32px; font-weight: 700; color: #111827;">${formattedAmount}</div>
                    </div>
                    <button id="aetherpay-close" style="
                        width: 36px;
                        height: 36px;
                        border-radius: 50%;
                        border: none;
                        background: #f3f4f6;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 20px;
                        color: #6b7280;
                    ">×</button>
                </div>

                <!-- Card Form -->
                <form id="aetherpay-form">
                    <div style="margin-bottom: 16px;">
                        <label style="display: block; font-size: 14px; font-weight: 500; color: #374151; margin-bottom: 6px;">
                            Card number
                        </label>
                        <input 
                            type="text" 
                            id="aetherpay-card-number"
                            placeholder="1234 5678 9012 3456"
                            maxlength="19"
                            autocomplete="cc-number"
                            style="
                                width: 100%;
                                padding: 12px 14px;
                                border: 1px solid #d1d5db;
                                border-radius: 8px;
                                font-size: 16px;
                                box-sizing: border-box;
                                outline: none;
                                transition: border-color 0.2s;
                            "
                        />
                    </div>

                    <div style="display: flex; gap: 12px; margin-bottom: 16px;">
                        <div style="flex: 1;">
                            <label style="display: block; font-size: 14px; font-weight: 500; color: #374151; margin-bottom: 6px;">
                                Expiry
                            </label>
                            <input 
                                type="text" 
                                id="aetherpay-expiry"
                                placeholder="MM/YY"
                                maxlength="5"
                                autocomplete="cc-exp"
                                style="
                                    width: 100%;
                                    padding: 12px 14px;
                                    border: 1px solid #d1d5db;
                                    border-radius: 8px;
                                    font-size: 16px;
                                    box-sizing: border-box;
                                    outline: none;
                                "
                            />
                        </div>
                        <div style="flex: 1;">
                            <label style="display: block; font-size: 14px; font-weight: 500; color: #374151; margin-bottom: 6px;">
                                CVC
                            </label>
                            <input 
                                type="text" 
                                id="aetherpay-cvc"
                                placeholder="123"
                                maxlength="4"
                                autocomplete="cc-csc"
                                style="
                                    width: 100%;
                                    padding: 12px 14px;
                                    border: 1px solid #d1d5db;
                                    border-radius: 8px;
                                    font-size: 16px;
                                    box-sizing: border-box;
                                    outline: none;
                                "
                            />
                        </div>
                    </div>

                    <div style="margin-bottom: 20px;">
                        <label style="display: block; font-size: 14px; font-weight: 500; color: #374151; margin-bottom: 6px;">
                            Name on card
                        </label>
                        <input 
                            type="text" 
                            id="aetherpay-name"
                            placeholder="John Doe"
                            autocomplete="cc-name"
                            style="
                                width: 100%;
                                padding: 12px 14px;
                                border: 1px solid #d1d5db;
                                border-radius: 8px;
                                font-size: 16px;
                                box-sizing: border-box;
                                outline: none;
                            "
                        />
                    </div>

                    <!-- Error Message -->
                    <div id="aetherpay-error" style="
                        display: none;
                        padding: 12px;
                        background: #fef2f2;
                        border: 1px solid #fecaca;
                        border-radius: 8px;
                        color: #dc2626;
                        font-size: 14px;
                        margin-bottom: 16px;
                    "></div>

                    <!-- Submit Button -->
                    <button 
                        type="submit" 
                        id="aetherpay-submit"
                        style="
                            width: 100%;
                            padding: 14px 20px;
                            background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
                            color: white;
                            border: none;
                            border-radius: 8px;
                            font-size: 16px;
                            font-weight: 600;
                            cursor: pointer;
                            transition: transform 0.1s, box-shadow 0.2s;
                        "
                    >
                        Pay ${formattedAmount}
                    </button>
                </form>

                <!-- Footer -->
                <div style="
                    margin-top: 20px;
                    padding-top: 16px;
                    border-top: 1px solid #e5e7eb;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    color: #9ca3af;
                    font-size: 12px;
                ">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    Secured by AetherPay
                </div>
            </div>
        `;
    }

    /**
     * Attach event listeners
     */
    private attachEventListeners(container: HTMLElement): void {
        // Close button
        container.querySelector('#aetherpay-close')?.addEventListener('click', () => {
            this.close();
        });

        // Form submission
        container.querySelector('#aetherpay-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleSubmit(container);
        });

        // Card number formatting
        const cardInput = container.querySelector('#aetherpay-card-number') as HTMLInputElement;
        cardInput?.addEventListener('input', (e) => {
            const input = e.target as HTMLInputElement;
            let value = input.value.replace(/\D/g, '');
            value = value.replace(/(.{4})/g, '$1 ').trim();
            input.value = value;
        });

        // Expiry formatting
        const expiryInput = container.querySelector('#aetherpay-expiry') as HTMLInputElement;
        expiryInput?.addEventListener('input', (e) => {
            const input = e.target as HTMLInputElement;
            let value = input.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = value.slice(0, 2) + '/' + value.slice(2);
            }
            input.value = value;
        });

        // Click outside to close
        this.modal?.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.close();
            }
        });
    }

    /**
     * Handle form submission
     */
    private async handleSubmit(container: HTMLElement): Promise<void> {
        const submitBtn = container.querySelector('#aetherpay-submit') as HTMLButtonElement;
        const errorDiv = container.querySelector('#aetherpay-error') as HTMLDivElement;

        // Get form values
        const cardNumber = (container.querySelector('#aetherpay-card-number') as HTMLInputElement).value;
        const expiry = (container.querySelector('#aetherpay-expiry') as HTMLInputElement).value;
        const cvc = (container.querySelector('#aetherpay-cvc') as HTMLInputElement).value;
        const name = (container.querySelector('#aetherpay-name') as HTMLInputElement).value;

        // Validate
        if (!cardNumber || !expiry || !cvc) {
            errorDiv.textContent = 'Please fill in all card details';
            errorDiv.style.display = 'block';
            return;
        }

        // Show loading state
        submitBtn.textContent = 'Processing...';
        submitBtn.disabled = true;
        errorDiv.style.display = 'none';

        try {
            // Parse expiry
            const [expMonth, expYear] = expiry.split('/');

            // Send to API
            const response = await fetch('/api/v1/payments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.config.apiKey}`,
                },
                body: JSON.stringify({
                    amount: this.config.amount,
                    currency: this.config.currency,
                    paymentMethod: {
                        type: 'card',
                        card: {
                            number: cardNumber.replace(/\s/g, ''),
                            expMonth,
                            expYear: '20' + expYear,
                            cvc,
                            name,
                        },
                    },
                    metadata: this.config.metadata,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Payment failed');
            }

            // Success!
            this.config.onSuccess?.({
                transactionId: data.transactionId,
                status: data.status,
                amount: this.config.amount,
                currency: this.config.currency,
                paymentMethod: 'card',
            });

            this.close();
        } catch (error: any) {
            errorDiv.textContent = error.message || 'Payment failed. Please try again.';
            errorDiv.style.display = 'block';

            this.config.onError?.({
                code: 'payment_failed',
                message: error.message,
            });
        } finally {
            submitBtn.textContent = `Pay ${this.formatCurrency(this.config.amount, this.config.currency)}`;
            submitBtn.disabled = false;
        }
    }

    /**
     * Format currency for display
     */
    private formatCurrency(amount: number, currency: string): string {
        const amountInMajor = amount / 100; // Convert cents to dollars
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency.toUpperCase(),
        }).format(amountInMajor);
    }
}

// Factory function for easy usage
export function checkout(config: AetherPayCheckoutConfig): AetherPayCheckout {
    const instance = new AetherPayCheckout(config);
    instance.open();
    return instance;
}

// Attach to window for script tag usage
if (typeof window !== 'undefined') {
    (window as any).AetherPay = {
        checkout,
        Checkout: AetherPayCheckout,
    };
}

export { AetherPayCheckout };
export default { checkout, Checkout: AetherPayCheckout };
