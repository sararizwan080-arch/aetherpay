export interface VaultedCard {
    token: string;
    last4: string;
    expiryMonth: string;
    expiryYear: string;
    cardBrand: string;
}

export interface CardDetails {
    number: string;
    expiryMonth: string;
    expiryYear: string;
    cvv?: string;
}

/**
 * Vault Service Interface
 * Abstracts the storage of sensitive card data (PCI Scope Reduction)
 */
export interface IVaultService {
    /**
     * Store card details and return a non-sensitive token
     */
    tokenize(card: CardDetails): Promise<VaultedCard>;

    /**
     * Retrieve original card details using a token
     * SECURITY: This should only be called right before PSP execution.
     */
    detokenize(token: string): Promise<CardDetails>;

    /**
     * Delete card data from vault
     */
    delete(token: string): Promise<void>;
}
