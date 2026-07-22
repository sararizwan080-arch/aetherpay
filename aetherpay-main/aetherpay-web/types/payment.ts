export type Currency = 'EUR' | 'USD' | 'GBP';

export interface CardData {
    number: string;
    expiryMonth: number;
    expiryYear: number;
    cvc: string;
    holderName?: string;
}

export interface PaymentRequest {
    id: string;
    amount: number;
    currency: Currency;
    merchantId: string;
    customerEmail?: string;
    cardData?: CardData;
    metadata?: Record<string, any>;
}

export interface AdapterResponse {
    success: boolean;
    pspReference?: string;
    errorCode?: string;
    errorMessage?: string;
    rawResponse?: any;
}

export interface BrandingSettings {
    brandName: string | null;
    logoUrl: string | null;
    primaryColor: string | null;
    accentColor: string | null;
    customDomain: string | null;
}
