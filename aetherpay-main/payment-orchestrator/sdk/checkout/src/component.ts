export class AetherPayCheckout extends HTMLElement {
    private shadow: ShadowRoot;
    private sessionToken: string = "";
    private config: any = null;
    private loading: boolean = false;

    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: 'open' });
    }

    static get observedAttributes() {
        return ['token', 'api-url'];
    }

    attributeChangedCallback(name: string, oldValue: string, newValue: string) {
        if (name === 'token' && oldValue !== newValue) {
            this.sessionToken = newValue;
            this.init();
        }
    }

    get apiUrl() {
        return this.getAttribute('api-url') || 'http://localhost:3001';
    }

    async init() {
        this.renderLoading();
        await this.fetchConfig();
    }

    async fetchConfig() {
        if (!this.sessionToken) return;
        try {
            const res = await fetch(`${this.apiUrl}/api/checkout/session/${this.sessionToken}`);
            if (!res.ok) throw new Error("Verification failed");
            this.config = await res.json();
            this.renderSuccess();
        } catch (err) {
            this.renderError(err);
        }
    }

    private validateLuhn(number: string) {
        let sum = 0;
        let shouldDouble = false;
        for (let i = number.length - 1; i >= 0; i--) {
            let digit = parseInt(number.charAt(i));
            if (shouldDouble) {
                if ((digit *= 2) > 9) digit -= 9;
            }
            sum += digit;
            shouldDouble = !shouldDouble;
        }
        return (sum % 10) === 0;
    }

    private getBrand(number: string) {
        if (number.startsWith('4')) return 'Visa';
        if (/^5[1-5]/.test(number)) return 'Mastercard';
        if (/^3[47]/.test(number)) return 'Amex';
        return 'Card';
    }

    renderLoading() {
        this.shadow.innerHTML = `
            <style>
                .loader { display: flex; align-items: center; justify-content: center; height: 300px; color: #6366f1; font-family: sans-serif; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; }
                .dot { width: 8px; height: 8px; background: #6366f1; border-radius: 50%; margin: 0 4px; animation: bounce 0.6s infinite alternate; }
                @keyframes bounce { to { transform: translateY(-10px); opacity: 0.5; } }
            </style>
            <div class="loader">
                Initializing Supreme Flow
                <div class="dot"></div><div class="dot" style="animation-delay: 0.2s"></div><div class="dot" style="animation-delay: 0.4s"></div>
            </div>
        `;
    }

    renderSuccess() {
        const amount = (this.config.amount / 1).toLocaleString('en-US', { style: 'currency', currency: this.config.currency || 'USD' });

        this.shadow.innerHTML = `
            <style>
                :host { display: block; font-family: 'Inter', sans-serif; --primary: #6366f1; --slate: #0f172a; }
                .supreme-container { background: var(--slate); color: white; border-radius: 24px; padding: 32px; border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); position: relative; overflow: hidden; }
                .supreme-container::before { content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; background: radial-gradient(circle at center, rgba(99,102,241,0.1) 0%, transparent 70%); pointer-events: none; }
                .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; }
                .brand { font-weight: 900; font-style: italic; letter-spacing: -1px; font-size: 1.25rem; }
                .brand span { color: var(--primary); }
                .amount-badge { background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.2); padding: 8px 16px; border-radius: 12px; font-weight: 800; font-size: 1.1rem; }
                .input-field { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 16px; width: 100%; color: white; margin-bottom: 16px; transition: all 0.3s; font-size: 1rem; box-sizing: border-box; outline: none; }
                .input-field:focus { border-color: var(--primary); background: rgba(255,255,255,0.08); box-shadow: 0 0 0 4px rgba(99,102,241,0.1); }
                .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
                .pay-btn { background: var(--primary); color: white; border: none; width: 100%; padding: 18px; border-radius: 16px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; cursor: pointer; transition: all 0.3s; margin-top: 16px; position: relative; overflow: hidden; }
                .pay-btn:hover { transform: translateY(-2px); box-shadow: 0 10px 20px -5px rgba(99,102,241,0.4); }
                .pay-btn:active { transform: scale(0.98); }
                .brand-icon { position: absolute; right: 16px; top: 50%; translate: 0 -50%; font-size: 0.8rem; font-weight: 800; color: rgba(255,255,255,0.3); }
                .validation-msg { font-size: 10px; color: #ef4444; margin-top: -12px; margin-bottom: 12px; display: none; font-weight: 700; text-transform: uppercase; }
            </style>
            <div class="supreme-container">
                <div class="header">
                    <div class="brand">Aether<span>Pay</span></div>
                    <div class="amount-badge">${amount}</div>
                </div>
                <div style="position: relative">
                    <input type="text" id="card" class="input-field" placeholder="0000 0000 0000 0000" maxlength="19">
                    <div id="brand" class="brand-icon">SECURE</div>
                </div>
                <div id="card-err" class="validation-msg">Invalid Card Number</div>
                <div class="grid-2">
                    <input type="text" id="expiry" class="input-field" placeholder="MM / YY" maxlength="7">
                    <input type="text" id="cvc" class="input-field" placeholder="CVC" maxlength="4">
                </div>
                <button id="pay" class="pay-btn">Authorize Payment</button>
            </div>
        `;

        this.attachEvents();
    }

    private attachEvents() {
        const card = this.shadow.getElementById('card') as HTMLInputElement;
        const brand = this.shadow.getElementById('brand');
        const err = this.shadow.getElementById('card-err');
        const payBtn = this.shadow.getElementById('pay') as HTMLButtonElement;

        card.addEventListener('input', (e: any) => {
            let val = e.target.value.replace(/\\D/g, '');
            if (val.length > 0) {
                e.target.value = val.match(/.{1,4}/g).join(' ');
                brand!.textContent = this.getBrand(val).toUpperCase();
            } else {
                brand!.textContent = 'SECURE';
            }
        });

        payBtn.addEventListener('click', async () => {
            const num = card.value.replace(/\\s/g, '');
            if (!this.validateLuhn(num)) {
                err!.style.display = 'block';
                return;
            }
            err!.style.display = 'none';
            payBtn.disabled = true;
            payBtn.textContent = 'Verifying Authenticity...';

            try {
                const res = await fetch(`${this.apiUrl}/api/checkout/sessions/${this.sessionToken}/pay`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ card: num })
                });
                const data = await res.json();
                if (data.success) {
                    this.shadow.innerHTML = `
                        <div style="text-align: center; padding: 48px; font-family: sans-serif; color: white; background: #0f172a; border-radius: 24px;">
                            <div style="font-size: 3rem; margin-bottom: 24px;">💎</div>
                            <h2 style="font-weight: 900; margin: 0; letter-spacing: -1px;">PAYMENT CRYSTALLIZED</h2>
                            <p style="color: #64748b; font-size: 0.9rem; margin-top: 8px;">Transaction ID: ${data.transactionId}</p>
                        </div>
                    `;
                }
            } catch (e) {
                payBtn.disabled = false;
                payBtn.textContent = 'Authorize Payment';
            }
        });
    }

    renderError(err: any) {
        this.shadow.innerHTML = `
            <div style="padding: 24px; background: rgba(239, 68, 68, 0.1); border: 1px solid #ef4444; color: #ef4444; border-radius: 16px; font-family: sans-serif; font-weight: 700;">
                SECURE FLOW INTERRUPTED: ${err.message}
            </div>
        `;
    }
}

if (!customElements.get('aetherpay-checkout')) {
    customElements.define('aetherpay-checkout', AetherPayCheckout);
}
