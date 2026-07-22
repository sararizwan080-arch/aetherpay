/**
 * Routing Types
 * 
 * Strict interfaces for routing candidates and decisions.
 * 
 * @module types/routing
 */

export interface RoutingCandidate {
    connectionId: string;
    pspType: string;
    priority: number;
    estimatedCost?: number;
}

export interface PaymentMetadata extends Record<string, unknown> {
    bin?: string;
    country?: string;
    userAgent?: string;
    pricing?: {
        originalAmount: number;
        surcharge: number;
        strategy: string;
    };
    routingLog?: string[];
    finalError?: string;
}
