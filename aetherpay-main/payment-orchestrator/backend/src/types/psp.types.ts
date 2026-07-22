/**
 * PSP Credential Types - Strict Type Definitions
 * 
 * Eliminates all `any` usage for PSP credentials with
 * discriminated unions and proper validation.
 * 
 * @version 2.0.0
 */

// ============================================================================
// BASE TYPES
// ============================================================================

/** Encrypted field wrapper - indicates data is AES-256-GCM encrypted */
export interface EncryptedField {
    version: number;
    keyId: string;
    data: string;
    iv: string;
    authTag: string;
    salt: string;
}

/** Decrypted credential - raw string value */
export type DecryptedCredential = string;

// ============================================================================
// STRIPE CREDENTIALS
// ============================================================================

export interface StripeCredentialsEncrypted {
    type: 'STRIPE';
    secret_key: EncryptedField;
    publishable_key?: EncryptedField;
    webhook_secret?: EncryptedField;
    account_id?: string; // Connect account ID (not encrypted)
}

export interface StripeCredentialsDecrypted {
    type: 'STRIPE';
    secretKey: string;
    publishableKey?: string;
    webhookSecret?: string;
    accountId?: string;
}

// ============================================================================
// PAYPAL CREDENTIALS
// ============================================================================

export interface PayPalCredentialsEncrypted {
    type: 'PAYPAL';
    client_id: EncryptedField;
    secret_key: EncryptedField;
    webhook_id?: string;
    sandbox: boolean;
}

export interface PayPalCredentialsDecrypted {
    type: 'PAYPAL';
    clientId: string;
    secretKey: string;
    webhookId?: string;
    sandbox: boolean;
}

// ============================================================================
// MOLLIE CREDENTIALS
// ============================================================================

export interface MollieCredentialsEncrypted {
    type: 'MOLLIE';
    api_key: EncryptedField;
    profile_id?: EncryptedField;
    organization_token?: EncryptedField;
}

export interface MollieCredentialsDecrypted {
    type: 'MOLLIE';
    apiKey: string;
    profileId?: string;
    organizationToken?: string;
}

// ============================================================================
// DLOCAL CREDENTIALS
// ============================================================================

export interface DLocalCredentialsEncrypted {
    type: 'DLOCAL';
    x_login: EncryptedField;
    x_trans_key: EncryptedField;
    secret_key: EncryptedField;
    sandbox: boolean;
}

export interface DLocalCredentialsDecrypted {
    type: 'DLOCAL';
    xLogin: string;
    xTransKey: string;
    secretKey: string;
    sandbox: boolean;
}

// ============================================================================
// LEMONSQUEEZY CREDENTIALS
// ============================================================================

export interface LemonSqueezyCredentialsEncrypted {
    type: 'LEMONSQUEEZY';
    api_key: EncryptedField;
    store_id: EncryptedField;
    webhook_secret?: EncryptedField;
}

export interface LemonSqueezyCredentialsDecrypted {
    type: 'LEMONSQUEEZY';
    apiKey: string;
    storeId: string;
    webhookSecret?: string;
}

// ============================================================================
// ADYEN CREDENTIALS
// ============================================================================

export interface AdyenCredentialsEncrypted {
    type: 'ADYEN';
    api_key: EncryptedField;
    merchant_account: string;
    client_key?: EncryptedField;
    hmac_key?: EncryptedField;
    live_prefix?: string;
    environment: 'TEST' | 'LIVE';
}

export interface AdyenCredentialsDecrypted {
    type: 'ADYEN';
    apiKey: string;
    merchantAccount: string;
    clientKey?: string;
    hmacKey?: string;
    livePrefix?: string;
    environment: 'TEST' | 'LIVE';
}

// ============================================================================
// CHECKOUT.COM CREDENTIALS
// ============================================================================

export interface CheckoutComCredentialsEncrypted {
    type: 'CHECKOUTCOM';
    secret_key: EncryptedField;
    public_key?: EncryptedField;
    webhook_signing_key?: EncryptedField;
    processing_channel_id?: string;
    environment: 'sandbox' | 'production';
}

export interface CheckoutComCredentialsDecrypted {
    type: 'CHECKOUTCOM';
    secretKey: string;
    publicKey?: string;
    webhookSigningKey?: string;
    processingChannelId?: string;
    environment: 'sandbox' | 'production';
}

// ============================================================================
// MOCK CREDENTIALS (Development Only)
// ============================================================================

export interface MockCredentialsEncrypted {
    type: 'MOCK';
    success_rate?: number;
    latency_ms?: number;
}

export interface MockCredentialsDecrypted {
    type: 'MOCK';
    successRate: number;
    latencyMs: number;
}

// ============================================================================
// DISCRIMINATED UNIONS
// ============================================================================

/** All encrypted credential types */
export type PSPCredentialsEncrypted =
    | StripeCredentialsEncrypted
    | PayPalCredentialsEncrypted
    | MollieCredentialsEncrypted
    | DLocalCredentialsEncrypted
    | LemonSqueezyCredentialsEncrypted
    | AdyenCredentialsEncrypted
    | CheckoutComCredentialsEncrypted
    | MockCredentialsEncrypted;

/** All decrypted credential types */
export type PSPCredentialsDecrypted =
    | StripeCredentialsDecrypted
    | PayPalCredentialsDecrypted
    | MollieCredentialsDecrypted
    | DLocalCredentialsDecrypted
    | LemonSqueezyCredentialsDecrypted
    | AdyenCredentialsDecrypted
    | CheckoutComCredentialsDecrypted
    | MockCredentialsDecrypted;

/** PSP Type string literals */
export type PSPType =
    | 'STRIPE'
    | 'PAYPAL'
    | 'MOLLIE'
    | 'DLOCAL'
    | 'LEMONSQUEEZY'
    | 'ADYEN'
    | 'CHECKOUTCOM'
    | 'MOCK';

// ============================================================================
// TYPE GUARDS
// ============================================================================

export function isStripeCredentials(
    creds: PSPCredentialsDecrypted
): creds is StripeCredentialsDecrypted {
    return creds.type === 'STRIPE';
}

export function isPayPalCredentials(
    creds: PSPCredentialsDecrypted
): creds is PayPalCredentialsDecrypted {
    return creds.type === 'PAYPAL';
}

export function isMollieCredentials(
    creds: PSPCredentialsDecrypted
): creds is MollieCredentialsDecrypted {
    return creds.type === 'MOLLIE';
}

export function isDLocalCredentials(
    creds: PSPCredentialsDecrypted
): creds is DLocalCredentialsDecrypted {
    return creds.type === 'DLOCAL';
}

export function isLemonSqueezyCredentials(
    creds: PSPCredentialsDecrypted
): creds is LemonSqueezyCredentialsDecrypted {
    return creds.type === 'LEMONSQUEEZY';
}

export function isAdyenCredentials(
    creds: PSPCredentialsDecrypted
): creds is AdyenCredentialsDecrypted {
    return creds.type === 'ADYEN';
}

export function isCheckoutComCredentials(
    creds: PSPCredentialsDecrypted
): creds is CheckoutComCredentialsDecrypted {
    return creds.type === 'CHECKOUTCOM';
}

export function isMockCredentials(
    creds: PSPCredentialsDecrypted
): creds is MockCredentialsDecrypted {
    return creds.type === 'MOCK';
}

// ============================================================================
// PSP CONNECTION TYPE
// ============================================================================

/** Strongly-typed PSP connection from database */
export interface TypedPspConnection {
    id: string;
    merchantId: string;
    pspType: PSPType;
    credentials: PSPCredentialsEncrypted;
    isActive: boolean;
    priority: number;
    createdAt: Date;
    updatedAt: Date;
}

/** PSP connection with decrypted credentials ready for execution */
export interface TypedPspConnectionForExecution {
    id: string;
    merchantId: string;
    pspType: PSPType;
    credentials: PSPCredentialsDecrypted;
}
