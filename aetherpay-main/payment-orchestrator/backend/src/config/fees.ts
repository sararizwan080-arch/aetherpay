/**
 * FEE CONFIGURATION
 * 
 * Centralized configuration for default platform fees and PSP cost estimates.
 * Used when dynamic values from database are not available.
 * 
 * @module config/fees
 */

export const FEE_CONFIG = {
    // Default Platform Revenue Model
    PLATFORM: {
        PERCENT: 0.01,      // 1.0%
        FLAT: 0.30,         // $0.30
        ROUTING_FEE: 0.05,  // $0.05
    },

    // Recovery Share (Success Commission)
    RECOVERY: {
        SHARE_PERCENT: 0.10 // 10%
    },

    // PSP Cost Estimates (for routing decisions)
    PSP: {
        STRIPE: {
            PERCENT: 0.029, // 2.9%
            FLAT: 0.30
        },
        PAYPAL: {
            PERCENT: 0.034, // 3.4%
            FLAT: 0.49
        },
        MOLLIE: {
            PERCENT: 0.025, // 2.5%
            FLAT: 0.25
        },
        DEFAULT: {
            PERCENT: 0.030, // 3.0%
            FLAT: 0
        }
    }
} as const;

export default FEE_CONFIG;
