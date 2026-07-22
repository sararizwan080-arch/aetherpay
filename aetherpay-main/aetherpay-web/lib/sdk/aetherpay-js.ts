export interface CardData {
    number: string;
    expiry_month: number;
    expiry_year: number;
    cvc: string;
    holder_name?: string;
}

export interface TokenizationResponse {
    token: string;
    brand: string;
    last4: string;
    expires_at: string;
}

export class AetherPay {
    private publishableKey: string;

    constructor(publishableKey: string) {
        if (!publishableKey.startsWith('pk_')) {
            throw new Error('Invalid AetherPay Publishable Key. Must start with pk_');
        }
        this.publishableKey = publishableKey;
    }

    /**
     * Securely tokenizes sensitive card data.
     * In a production environment, this would call a dedicated PCI-DSS vault endpoint.
     */
    async tokenize(card: CardData): Promise<TokenizationResponse> {
        const response = await fetch('/api/vault/tokenize', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-AetherPay-Key': this.publishableKey
            },
            body: JSON.stringify(card)
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Tokenization Failed');
        }

        return await response.json();
    }
}
