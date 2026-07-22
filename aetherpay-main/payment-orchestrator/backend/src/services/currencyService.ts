/**
 * Multi-Currency & FX Service
 * 
 * Provides:
 * - Real-time FX rate fetching
 * - Currency conversion for checkout
 * - Merchant settlement currency
 * - FX markup configuration
 * 
 * @module services/currencyService
 */
import prisma from '../config/db';
import { logger } from '../utils/logger';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface FXRate {
    from: string;
    to: string;
    rate: number;
    timestamp: Date;
    source: string;
}

export interface ConversionResult {
    originalAmount: number;
    originalCurrency: string;
    convertedAmount: number;
    convertedCurrency: string;
    rate: number;
    markup: number;
    effectiveRate: number;
    timestamp: Date;
}

export interface MerchantCurrencyConfig {
    supportedCurrencies: string[];
    settlementCurrency: string;
    markupPercent: number;
}

// ============================================================================
// FX RATES CACHE (in production, use Redis)
// ============================================================================

const RATES_CACHE: Map<string, { rate: number; timestamp: Date }> = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Base rates against USD (simulated - in production, fetch from API)
const BASE_RATES: Record<string, number> = {
    'USD': 1.0,
    'EUR': 0.92,
    'GBP': 0.79,
    'CAD': 1.36,
    'AUD': 1.53,
    'JPY': 149.50,
    'CHF': 0.88,
    'CNY': 7.24,
    'INR': 83.12,
    'BRL': 4.97,
    'MXN': 17.15,
    'SGD': 1.34,
    'HKD': 7.82,
    'SEK': 10.42,
    'NOK': 10.67,
    'DKK': 6.87,
    'PLN': 3.98,
    'ZAR': 18.76,
    'NZD': 1.64,
    'THB': 35.67
};

// ============================================================================
// CURRENCY SERVICE
// ============================================================================

export const currencyService = {
    /**
     * Get supported currencies
     */
    getSupportedCurrencies(): string[] {
        return Object.keys(BASE_RATES);
    },

    /**
     * Get current FX rate
     */
    async getRate(from: string, to: string): Promise<FXRate> {
        const cacheKey = `${from}-${to}`;
        const cached = RATES_CACHE.get(cacheKey);

        if (cached && Date.now() - cached.timestamp.getTime() < CACHE_TTL_MS) {
            return {
                from,
                to,
                rate: cached.rate,
                timestamp: cached.timestamp,
                source: 'cache'
            };
        }

        // Calculate rate
        const rate = this.calculateRate(from, to);

        // Cache it
        RATES_CACHE.set(cacheKey, { rate, timestamp: new Date() });

        return {
            from,
            to,
            rate,
            timestamp: new Date(),
            source: 'calculated'
        };
    },

    /**
     * Convert amount between currencies
     */
    async convert(
        amount: number,
        from: string,
        to: string,
        markupPercent: number = 0
    ): Promise<ConversionResult> {
        logger.info('[Currency] Converting', { amount, from, to, markupPercent });

        const fxRate = await this.getRate(from, to);
        const markup = markupPercent / 100;
        const effectiveRate = fxRate.rate * (1 + markup);
        const convertedAmount = Math.round(amount * effectiveRate * 100) / 100;

        return {
            originalAmount: amount,
            originalCurrency: from,
            convertedAmount,
            convertedCurrency: to,
            rate: fxRate.rate,
            markup: markupPercent,
            effectiveRate,
            timestamp: fxRate.timestamp
        };
    },

    /**
     * Get display prices in multiple currencies
     */
    async getMultiCurrencyPrices(
        baseAmount: number,
        baseCurrency: string,
        targetCurrencies: string[],
        markupPercent: number = 0
    ): Promise<Record<string, number>> {
        const prices: Record<string, number> = {};
        prices[baseCurrency] = baseAmount;

        for (const currency of targetCurrencies) {
            if (currency === baseCurrency) continue;
            const result = await this.convert(baseAmount, baseCurrency, currency, markupPercent);
            prices[currency] = result.convertedAmount;
        }

        return prices;
    },

    /**
     * Get merchant currency configuration
     */
    async getMerchantConfig(merchantId: string): Promise<MerchantCurrencyConfig> {
        const merchant = await prisma.merchant.findUnique({
            where: { id: merchantId },
            select: { currencyConfig: true }
        });

        if (merchant?.currencyConfig) {
            return JSON.parse(merchant.currencyConfig as string);
        }

        // Default config
        return {
            supportedCurrencies: ['USD', 'EUR', 'GBP'],
            settlementCurrency: 'USD',
            markupPercent: 2.0
        };
    },

    /**
     * Update merchant currency configuration
     */
    async updateMerchantConfig(
        merchantId: string,
        config: Partial<MerchantCurrencyConfig>
    ): Promise<MerchantCurrencyConfig> {
        const existing = await this.getMerchantConfig(merchantId);
        const updated = { ...existing, ...config };

        await prisma.merchant.update({
            where: { id: merchantId },
            data: { currencyConfig: JSON.stringify(updated) }
        });

        logger.info('[Currency] Merchant config updated', { merchantId, config: updated });
        return updated;
    },

    /**
     * Calculate settlement amount in merchant's currency
     */
    async calculateSettlement(
        amount: number,
        transactionCurrency: string,
        merchantId: string
    ): Promise<{ settlementAmount: number; settlementCurrency: string; fxRate: number }> {
        const config = await this.getMerchantConfig(merchantId);

        if (transactionCurrency === config.settlementCurrency) {
            return {
                settlementAmount: amount,
                settlementCurrency: config.settlementCurrency,
                fxRate: 1.0
            };
        }

        const fxRate = await this.getRate(transactionCurrency, config.settlementCurrency);
        const settlementAmount = Math.round(amount * fxRate.rate * 100) / 100;

        return {
            settlementAmount,
            settlementCurrency: config.settlementCurrency,
            fxRate: fxRate.rate
        };
    },

    /**
     * Check if currency pair is supported
     */
    isSupported(from: string, to: string): boolean {
        return from in BASE_RATES && to in BASE_RATES;
    },

    /**
     * Format amount for display
     */
    formatAmount(amount: number, currency: string): string {
        const formatter = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        return formatter.format(amount);
    },

    /**
     * Get currency symbol
     */
    getSymbol(currency: string): string {
        const symbols: Record<string, string> = {
            'USD': '$',
            'EUR': '€',
            'GBP': '£',
            'JPY': '¥',
            'CNY': '¥',
            'INR': '₹',
            'BRL': 'R$',
            'CAD': 'C$',
            'AUD': 'A$',
            'CHF': 'Fr',
            'HKD': 'HK$',
            'SGD': 'S$'
        };
        return symbols[currency] || currency;
    },

    // ========================================================================
    // HELPERS
    // ========================================================================

    calculateRate(from: string, to: string): number {
        const fromRate = BASE_RATES[from];
        const toRate = BASE_RATES[to];

        if (!fromRate || !toRate) {
            throw new Error(`Unsupported currency pair: ${from}/${to}`);
        }

        // Convert: 1 from = X to
        // 1 USD = 0.92 EUR, 1 EUR = 1/0.92 USD
        // 1 EUR = 0.79/0.92 GBP
        return toRate / fromRate;
    },

    /**
     * Refresh rates from external API (placeholder)
     */
    async refreshRates(): Promise<void> {
        // In production: Fetch from external FX API
        // - Open Exchange Rates: https://openexchangerates.org/
        // - Fixer.io: https://fixer.io/
        // - XE: https://www.xe.com/xecurrencydata/

        logger.info('[Currency] Rates refreshed (simulated)');
        RATES_CACHE.clear();
    }
};

export default currencyService;
