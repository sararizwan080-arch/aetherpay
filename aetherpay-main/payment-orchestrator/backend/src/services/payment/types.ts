export type PSPStatus = 'COMPLETED' | 'PENDING' | 'FAILED' | 'AUTHORIZING' | 'REFUNDED';

export interface UnifiedPaymentRequest {
    amount: number;
    currency: string;
    description?: string;
    paymentMethodId?: string; // Standardized token or PM ID
    customerEmail?: string;
    metadata?: Record<string, unknown>;
    captureMethod?: 'automatic' | 'manual';
    returnUrl?: string; // For 3DS redirects
}

export interface UnifiedPaymentResponse {
    success: boolean;
    reference: string; // PSP's unique ID
    status: PSPStatus;
    rawResponse: Record<string, unknown>;
    error?: {
        code: string; // Standardized error code
        message: string;
        declineCode?: string; // Original PSP decline code
    };
    nextAction?: {
        type: 'redirect' | 'vouchers' | 'wait';
        url?: string;
        clientSecret?: string;
        data?: Record<string, unknown>;
    };
}

export interface IPaymentAdapter {
    id: string;
    name: string;

    authorize(request: UnifiedPaymentRequest, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
    capture(referenceId: string, amount?: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
    refund(referenceId: string, amount: number, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
    void(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
    getInquiry(referenceId: string, signal?: AbortSignal): Promise<UnifiedPaymentResponse>;
}
