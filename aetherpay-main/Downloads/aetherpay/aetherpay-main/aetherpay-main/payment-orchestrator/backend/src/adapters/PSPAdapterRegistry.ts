/**
 * PSP Adapter Registry
 * 
 * Singleton registry that manages all PSP adapters.
 * When a merchant adds a new PSP connection, they automatically get
 * webhook verification capability for that PSP.
 */
import { IPSPAdapter } from './IPSPAdapter';
import { StripeAdapter } from './StripeAdapter';
import { DLocalAdapter } from './DLocalAdapter';
import { PayPalAdapter } from './PayPalAdapter';
import { MollieAdapter } from './MollieAdapter';
import { PixAdapter } from './PixAdapter';
import { UpiAdapter } from './UpiAdapter';
import { logger } from '../utils/logger';

class PSPAdapterRegistry {
    private static instance: PSPAdapterRegistry;
    private adapters: Map<string, IPSPAdapter> = new Map();

    private constructor() {
        // Register all known adapters on initialization
        this.registerBuiltInAdapters();
    }

    static getInstance(): PSPAdapterRegistry {
        if (!PSPAdapterRegistry.instance) {
            PSPAdapterRegistry.instance = new PSPAdapterRegistry();
        }
        return PSPAdapterRegistry.instance;
    }

    /**
     * Register built-in adapters for all supported PSPs
     */
    private registerBuiltInAdapters(): void {
        // Core PSPs - All with webhook verification
        this.register(new StripeAdapter());
        this.register(new DLocalAdapter());
        this.register(new PayPalAdapter());
        this.register(new MollieAdapter());
        this.register(new PixAdapter());
        this.register(new UpiAdapter());

        // Extensibility: Add more PSPs here as they're implemented
        // this.register(new AdyenAdapter());
        // this.register(new CheckoutAdapter());
        // this.register(new AuthorizeNetAdapter());

        logger.info(`[PSPRegistry] Initialized with ${this.adapters.size} adapters: ${this.getSupportedPSPs().join(', ')}`);
    }

    /**
     * Register a new PSP adapter
     */
    register(adapter: IPSPAdapter): void {
        const key = adapter.pspType.toUpperCase();
        if (this.adapters.has(key)) {
            logger.warn(`[PSPRegistry] Overwriting existing adapter for ${key}`);
        }
        this.adapters.set(key, adapter);
        logger.debug(`[PSPRegistry] Registered adapter: ${key}`);
    }

    /**
     * Get an adapter by PSP type
     */
    getAdapter(pspType: string): IPSPAdapter | undefined {
        return this.adapters.get(pspType.toUpperCase());
    }

    /**
     * Check if a PSP type is supported
     */
    isSupported(pspType: string): boolean {
        return this.adapters.has(pspType.toUpperCase());
    }

    /**
     * Get list of all supported PSP types
     */
    getSupportedPSPs(): string[] {
        return Array.from(this.adapters.keys());
    }
}

// Export singleton instance
export const pspRegistry = PSPAdapterRegistry.getInstance();

// Also export class for testing
export { PSPAdapterRegistry };
