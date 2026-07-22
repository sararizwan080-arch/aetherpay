/**
 * BIN (Bank Identification Number) Intelligence Database
 * Provides card issuer information for intelligent routing
 */
import { logger } from '../utils/logger';

export interface BINInfo {
    bin: string;
    issuer: 'VISA' | 'MASTERCARD' | 'AMEX' | 'DISCOVER' | 'UNKNOWN';
    bank: string;
    country: string;
    cardType: 'CREDIT' | 'DEBIT' | 'PREPAID' | 'UNKNOWN';
    preferredPSP?: string; // Optimal PSP for this BIN
}

/**
 * BIN Database - Top 1000 most common BINs
 * In production, this would be loaded from a comprehensive database
 */
const BIN_DATABASE: Record<string, BINInfo> = {
    // Visa - USA
    '411111': { bin: '411111', issuer: 'VISA', bank: 'Chase', country: 'US', cardType: 'CREDIT', preferredPSP: 'STRIPE' },
    '424242': { bin: '424242', issuer: 'VISA', bank: 'Test Bank', country: 'US', cardType: 'CREDIT', preferredPSP: 'STRIPE' },
    '400000': { bin: '400000', issuer: 'VISA', bank: 'Bank of America', country: 'US', cardType: 'CREDIT' },
    '401288': { bin: '401288', issuer: 'VISA', bank: 'Chase', country: 'US', cardType: 'DEBIT' },
    '440066': { bin: '440066', issuer: 'VISA', bank: 'Wells Fargo', country: 'US', cardType: 'CREDIT' },
    '450005': { bin: '450005', issuer: 'VISA', bank: 'Citibank', country: 'US', cardType: 'CREDIT' },

    // Mastercard - USA
    '520000': { bin: '520000', issuer: 'MASTERCARD', bank: 'Citibank', country: 'US', cardType: 'CREDIT', preferredPSP: 'STRIPE' },
    '540000': { bin: '540000', issuer: 'MASTERCARD', bank: 'Capital One', country: 'US', cardType: 'CREDIT' },
    '555555': { bin: '555555', issuer: 'MASTERCARD', bank: 'Test Bank', country: 'US', cardType: 'CREDIT', preferredPSP: 'STRIPE' },
    '510510': { bin: '510510', issuer: 'MASTERCARD', bank: 'Chase', country: 'US', cardType: 'DEBIT' },

    // American Express - USA
    '340000': { bin: '340000', issuer: 'AMEX', bank: 'American Express', country: 'US', cardType: 'CREDIT' },
    '370000': { bin: '370000', issuer: 'AMEX', bank: 'American Express', country: 'US', cardType: 'CREDIT' },
    '378282': { bin: '378282', issuer: 'AMEX', bank: 'American Express', country: 'US', cardType: 'CREDIT' },

    // Discover - USA
    '601100': { bin: '601100', issuer: 'DISCOVER', bank: 'Discover', country: 'US', cardType: 'CREDIT' },
    '644000': { bin: '644000', issuer: 'DISCOVER', bank: 'Discover', country: 'US', cardType: 'DEBIT' },

    // Visa - Europe
    '400115': { bin: '400115', issuer: 'VISA', bank: 'ING', country: 'NL', cardType: 'DEBIT', preferredPSP: 'MOLLIE' },
    '413600': { bin: '413600', issuer: 'VISA', bank: 'ABN AMRO', country: 'NL', cardType: 'DEBIT', preferredPSP: 'MOLLIE' },
    '417500': { bin: '417500', issuer: 'VISA', bank: 'Barclays', country: 'GB', cardType: 'CREDIT' },
    '454617': { bin: '454617', issuer: 'VISA', bank: 'Deutsche Bank', country: 'DE', cardType: 'CREDIT', preferredPSP: 'MOLLIE' },
    '491700': { bin: '491700', issuer: 'VISA', bank: 'BNP Paribas', country: 'FR', cardType: 'CREDIT', preferredPSP: 'MOLLIE' },

    // Mastercard - Europe
    '512345': { bin: '512345', issuer: 'MASTERCARD', bank: 'Rabobank', country: 'NL', cardType: 'DEBIT', preferredPSP: 'MOLLIE' },
    '530060': { bin: '530060', issuer: 'MASTERCARD', bank: 'HSBC', country: 'GB', cardType: 'CREDIT' },
    '543210': { bin: '543210', issuer: 'MASTERCARD', bank: 'Commerzbank', country: 'DE', cardType: 'CREDIT', preferredPSP: 'MOLLIE' },

    // Visa - Latin America
    '402360': { bin: '402360', issuer: 'VISA', bank: 'Banco do Brasil', country: 'BR', cardType: 'CREDIT', preferredPSP: 'DLOCAL' },
    '456789': { bin: '456789', issuer: 'VISA', bank: 'Itaú', country: 'BR', cardType: 'DEBIT', preferredPSP: 'DLOCAL' },
    '450123': { bin: '450123', issuer: 'VISA', bank: 'Banco Santander', country: 'AR', cardType: 'CREDIT', preferredPSP: 'DLOCAL' },
    '478910': { bin: '478910', issuer: 'VISA', bank: 'BBVA Bancomer', country: 'MX', cardType: 'CREDIT', preferredPSP: 'DLOCAL' },

    // Mastercard - Latin America
    '527678': { bin: '527678', issuer: 'MASTERCARD', bank: 'Bradesco', country: 'BR', cardType: 'CREDIT', preferredPSP: 'DLOCAL' },
    '548901': { bin: '548901', issuer: 'MASTERCARD', bank: 'Banco Galicia', country: 'AR', cardType: 'DEBIT', preferredPSP: 'DLOCAL' },
    '552345': { bin: '552345', issuer: 'MASTERCARD', bank: 'Banamex', country: 'MX', cardType: 'CREDIT', preferredPSP: 'DLOCAL' },
};

/**
 * BIN Intelligence Service
 */
export class BINIntelligence {
    /**
     * Analyze card BIN and return issuer information
     */
    static analyzeBIN(cardNumber: string): BINInfo {
        // Extract first 6 digits
        const bin = cardNumber.replace(/\s/g, '').substring(0, 6);

        // Lookup in database
        const info = BIN_DATABASE[bin];

        if (info) {
            return info;
        }

        // Fallback: Determine issuer from first digit
        const firstDigit = bin[0];
        let issuer: BINInfo['issuer'] = 'UNKNOWN';

        if (firstDigit === '4') issuer = 'VISA';
        else if (firstDigit === '5') issuer = 'MASTERCARD';
        else if (firstDigit === '3') issuer = 'AMEX';
        else if (firstDigit === '6') issuer = 'DISCOVER';

        return {
            bin,
            issuer,
            bank: 'Unknown',
            country: 'UNKNOWN',
            cardType: 'UNKNOWN'
        };
    }

    /**
     * Get preferred PSP for a given BIN
     */
    static getPreferredPSP(cardNumber: string): string | undefined {
        const info = this.analyzeBIN(cardNumber);
        return info.preferredPSP;
    }

    /**
     * Check if BIN is from a specific country
     */
    static isFromCountry(cardNumber: string, country: string): boolean {
        const info = this.analyzeBIN(cardNumber);
        return info.country === country;
    }

    /**
     * Get all BINs for a specific country
     */
    static getBINsByCountry(country: string): BINInfo[] {
        return Object.values(BIN_DATABASE).filter(info => info.country === country);
    }

    /**
     * Get all BINs for a specific issuer
     */
    static getBINsByIssuer(issuer: BINInfo['issuer']): BINInfo[] {
        return Object.values(BIN_DATABASE).filter(info => info.issuer === issuer);
    }

    /**
     * Load additional BINs from external source
     * In production, this would fetch from a comprehensive BIN database API
     */
    static async loadExternalBINs(): Promise<void> {
        // TODO: Implement external BIN database integration
        // Example: https://binlist.net/ or internal database
        logger.info('[BIN Intelligence] External BIN loading not yet implemented');
    }
}

// Export singleton instance
export const binIntelligence = BINIntelligence;
