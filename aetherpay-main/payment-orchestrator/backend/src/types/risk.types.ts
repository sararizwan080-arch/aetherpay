/**
 * Risk-related type definitions
 */

export interface RiskSignal {
    level: "LOW" | "MEDIUM" | "HIGH";
    reason: string;
    score: number;
}

export interface RiskAnalysisRequest {
    email?: string;
    ip?: string;
    bin?: string;
    merchantId?: string;
}
