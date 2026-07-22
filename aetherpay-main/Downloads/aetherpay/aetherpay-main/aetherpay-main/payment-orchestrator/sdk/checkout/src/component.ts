export class AetherPayCheckout extends HTMLElement {
    private shadow: ShadowRoot;
    private sessionToken: string = "";
    private config: any = null;

    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: 'open' });
    }

    static get observedAttributes() {
        return ['token'];
    }

    attributeChangedCallback(name: string, oldValue: string, newValue: string) {
        if (name === 'token' && oldValue !== newValue) {
            this.sessionToken = newValue;
            this.render();
            this.fetchConfig();
        }
    }

    async fetchConfig() {
        if (!this.sessionToken) return;

        try {
            // TODO: Point to real backend API
            const res = await fetch(`http://localhost:3000/api/checkout/session/${this.sessionToken}`);
            if (!res.ok) throw new Error("Failed to load session");
            this.config = await res.json();
            this.renderSuccess();
        } catch (err) {
            this.renderError(err);
        }
    }

    render() {
        // Initial Loading State
        this.shadow.innerHTML = `
            <style>
                :host {
                    display: block;
                    font-family: var(--gp-font-family, 'Inter', sans-serif);
                    --primary: var(--gp-primary-color, #6366f1);
                    --bg: var(--gp-bg-color, #ffffff);
                }
                .container {
                    border: 1px solid var(--gp-border-color, #e2e8f0);
                    border-radius: var(--gp-radius, 12px);
                    background: var(--bg);
                    padding: 24px;
                    max-width: 480px;
                    margin: 0 auto;
                    box-shadow: var(--gp-shadow, 0 4px 6px -1px rgb(0 0 0 / 0.1));
                }
                .loader {
                    text-align: center;
                    color: var(--primary);
                    padding: 20px;
                }
            </style>
            <div class="container">
                <div class="loader">Loading AetherPay Secure Checkout...</div>
            </div>
        `;
    }

    renderSuccess() {
        // Dynamic Layout based on Dashboard Configuration
        const methods = this.config.paymentMethods || [];

        this.shadow.innerHTML = `
            <style>
                :host {
                    display: block;
                    font-family: var(--gp-font-family, 'Inter', sans-serif);
                    --primary: var(--gp-primary-color, #6366f1);
                    --text: var(--gp-text-color, #1e293b);
                }
                .container {
                    background: var(--gp-bg-color, #ffffff);
                    border-radius: var(--gp-radius, 12px);
                    padding: 24px;
                    border: 1px solid var(--gp-border-color, #e2e8f0);
                }
                h2 {
                    margin: 0 0 20px 0;
                    color: var(--text);
                    font-size: 1.25rem;
                }
                .method-grid {
                    display: grid;
                    gap: 12px;
                }
                .method-btn {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    width: 100%;
                    padding: 16px;
                    border: 1px solid var(--gp-border-color, #e2e8f0);
                    border-radius: 8px;
                    background: white;
                    cursor: pointer;
                    transition: all 0.2s;
                    font-weight: 500;
                }
                .method-btn:hover {
                    border-color: var(--primary);
                    background: var(--gp-hover-bg, #f8fafc);
                }
                .btn-primary {
                    background: var(--primary);
                    color: white;
                    border-radius: 8px;
                    width: 100%;
                    padding: 14px;
                    border: none;
                    font-weight: 600;
                    margin-top: 20px;
                    cursor: pointer;
                }
            </style>
            <div class="container">
                <h2>${this.config.title || 'Pay Securely'}</h2>
                <div class="method-grid">
                    ${methods.map((m: any) => `
                        <button class="method-btn">
                            ${m.icon ? `<img src="${m.icon}" width="24" />` : ''}
                            <span>${m.label}</span>
                        </button>
                    `).join('')}
                </div>
                
                ${this.config.allowCard ? `
                    <div style="margin-top: 20px; border-top: 1px solid #eee; padding-top: 20px;">
                        <input type="text" placeholder="Card Number" style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 6px; margin-bottom: 10px;">
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                            <input type="text" placeholder="MM/YY" style="padding: 12px; border: 1px solid #ddd; border-radius: 6px;">
                            <input type="text" placeholder="CVC" style="padding: 12px; border: 1px solid #ddd; border-radius: 6px;">
                        </div>
                    </div>
                    <button class="btn-primary">Pay ${this.config.amount} ${this.config.currency}</button>
                ` : ''}
            </div>
        `;
    }

    renderError(err: any) {
        this.shadow.innerHTML = `
            <div style="color: red; padding: 20px; border: 1px solid red; border-radius: 8px;">
                Error loading checkout: ${err.message}
            </div>
        `;
    }
}

// Auto-register only if not already defined
if (!customElements.get('aetherpay-checkout')) {
    customElements.define('aetherpay-checkout', AetherPayCheckout);
}
