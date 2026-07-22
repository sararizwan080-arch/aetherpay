import { Transaction } from "@repo/database";

/**
 * Unified Payment Response
 */
export interface AdapterResponse {
    success: boolean;
    pspReference?: string;
    errorCode?: string;
    errorMessage?: string;
    nextAction?: {
        type: "REDIRECT" | "IFRAME" | "FORM";
        url: string;
        method?: "GET" | "POST";
        data?: Record<string, string>;
    };
    rawResponse?: unknown;
}

/**
 * Payment Request Data
 */
export interface PaymentRequest {
    id: string;
    amount: number;
    currency: string;
    merchantId: string;
    customerEmail?: string;
}

/**
 * Card Data for Payment
 */
export interface CardData {
    number: string;
    expiryMonth: string;
    expiryYear: string;
    cvc: string;
    cardholderName?: string;
    billingAddress?: Record<string, string>;
}

/**
 * PSP Credentials
 */
export interface PSPCredentials {
    api_key?: string;
    secret_key?: string;
    username?: string;
    password?: string;
    token?: string;
    terminal_token?: string;
    environment?: "sandbox" | "staging" | "production";
    return_url?: string;
    [key: string]: string | undefined;
}

/**
 * Base Adapter Interface
 * Every PSP integration must implement this to ensure the orchestrator 
 * can treat them as interchangeable "Sovereign Nodes".
 */
export abstract class BaseAdapter {
    protected credentials: PSPCredentials;

    constructor(credentials: PSPCredentials | Record<string, string>) {
        this.credentials = credentials as PSPCredentials;
    }

    /**
     * The core payment processing method
     */
    abstract processPayment(request: PaymentRequest, cardData?: CardData): Promise<AdapterResponse>;

    /**
     * Refund processing
     */
    abstract processRefund(transaction: Transaction, amount: number): Promise<AdapterResponse>;

    /**
     * Health check for this PSP connection
     */
    abstract checkHealth(): Promise<boolean>;

    /**
     * Handle incoming webhooks (optional)
     */
    handleWebhook?(payload: unknown, signature: string): Promise<unknown>;
}
