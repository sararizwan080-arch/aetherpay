export interface VaultTokenResponse {
    token: string;
    brand: string;
    last4: string;
    bin: string;
    expiresAt: Date;
}

export interface DetokenizedCard {
    number: string;
    expiry_month: number;
    expiry_year: number;
    cvc?: string;
}

/**
 * Vault Provider Interface
 * 
 * Abstraction for tokenizing and detokenizing card data.
 * Supports internal (encrypted DB) and external (VGS/Skyflow) vaults.
 */
export interface VaultProvider {
    name: string;

    /**
     * Tokenize raw card data.
     * In an ideal "Isolated" flow, this is done by the proxy, but we support
     * backend-tokenization for migration/legacy reasons.
     */
    tokenize(merchantId: string, cardData: any): Promise<VaultTokenResponse>;

    /**
     * Detokenize a token (Resolve back to PAN)
     */
    detokenize(tokenId: string): Promise<DetokenizedCard>;

    /**
     * Optional: Register a token that was ALREADY tokenized by a proxy (VGS)
     */
    registerToken?(merchantId: string, externalToken: string, metadata: any): Promise<VaultTokenResponse>;

    /**
     * List active tokens for a merchant.
     */
    listTokens(merchantId: string): Promise<Array<any>>;
}
