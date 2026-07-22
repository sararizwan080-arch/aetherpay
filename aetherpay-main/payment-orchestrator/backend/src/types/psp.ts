/**
 * PSP Credentials Type Definitions
 * 
 * Strongly typed interfaces for PSP credentials to replace `as any` casts.
 */

/**
 * Base interface for all PSP credentials
 */
export interface BasePSPCredentials {
    webhookSecret?: string;
}

/**
 * Stripe credentials
 */
export interface StripeCredentials extends BasePSPCredentials {
    secret_key: string;
    publishable_key?: string;
}

/**
 * PayPal credentials
 */
export interface PayPalCredentials extends BasePSPCredentials {
    client_id: string;
    secret_key: string;
    sandbox?: boolean;
}

/**
 * dLocal credentials
 */
export interface DLocalCredentials extends BasePSPCredentials {
    x_login: string;
    x_trans_key: string;
    secret_key: string;
}

/**
 * Mollie credentials
 */
export interface MollieCredentials extends BasePSPCredentials {
    api_key: string;
    profile_id?: string;
}

/**
 * LemonSqueezy credentials
 */
export interface LemonSqueezyCredentials extends BasePSPCredentials {
    store_id: string;
    api_key?: string;
}

/**
 * Union type for all PSP credentials
 */
export type PSPCredentialsMap = {
    STRIPE: StripeCredentials;
    PAYPAL: PayPalCredentials;
    DLOCAL: DLocalCredentials;
    MOLLIE: MollieCredentials;
    LEMONSQUEEZY: LemonSqueezyCredentials;
    MOCK: BasePSPCredentials;
};

/**
 * Generic PSP credentials (for when type is unknown)
 */
export type AnyPSPCredentials =
    | StripeCredentials
    | PayPalCredentials
    | DLocalCredentials
    | MollieCredentials
    | LemonSqueezyCredentials
    | BasePSPCredentials;

/**
 * Helper type to get credentials for a specific PSP
 */
export type CredentialsFor<T extends keyof PSPCredentialsMap> = PSPCredentialsMap[T];

/**
 * Encrypted credentials wrapper (stored in PspConnection.credentials)
 */
export interface EncryptedCredentials {
    encrypted: true;
    data: {
        version: number;
        keyId: string;
        data: string;
        iv: string;
        authTag: string;
        salt: string;
    };
}

/**
 * Stored credentials can be either encrypted or legacy plaintext
 */
export type StoredCredentials = EncryptedCredentials | AnyPSPCredentials;
