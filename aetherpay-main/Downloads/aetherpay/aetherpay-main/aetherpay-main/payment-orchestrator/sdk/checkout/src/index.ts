import './component';

export interface AetherPayOptions {
    publishableKey: string;
    apiUrl?: string; // Optional custom API URL
}

// Default API URL - should be overridden in production
const DEFAULT_API_URL = typeof window !== 'undefined'
    ? (window as unknown as { AETHERPAY_API_URL?: string }).AETHERPAY_API_URL || 'https://api.aetherpay.io'
    : 'https://api.aetherpay.io';

export function loadAetherPay(key: string, options?: { apiUrl?: string }): Promise<AetherPayInstance> {
    return new Promise((resolve) => {
        if (typeof window === 'undefined') {
            // Server-side rendering - return stub
            resolve(new AetherPayInstance(key, DEFAULT_API_URL));
            return;
        }

        const apiUrl = options?.apiUrl || DEFAULT_API_URL;
        resolve(new AetherPayInstance(key, apiUrl));
    });
}

class AetherPayInstance {
    constructor(private key: string, private apiUrl: string) { }

    createSession(data: { amount: number; currency: string; metadata?: Record<string, string> }): Promise<{ token: string }> {
        return fetch(`${this.apiUrl}/api/checkout/sessions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.key}`
            },
            body: JSON.stringify(data)
        }).then(res => res.json());
    }
}
