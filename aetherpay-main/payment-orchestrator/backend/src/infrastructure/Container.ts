/**
 * Lightweight Dependency Injection Container
 * 
 * Manages service singletons and allows for easy mocking in tests.
 */
export class Container {
    private static instances = new Map<string, any>();

    /**
     * Register a service instance
     */
    static register<T>(key: string, instance: T): void {
        this.instances.set(key, instance);
    }

    /**
     * Resolve a service instance
     */
    static resolve<T>(key: string): T {
        const instance = this.instances.get(key);
        if (!instance) {
            throw new Error(`[Container] Service not found: ${key}`);
        }
        return instance;
    }

    /**
     * Clear all registered services (useful for tests)
     */
    static clear(): void {
        this.instances.clear();
    }
}

// Service Keys
export const TYPES = {
    FraudService: 'FraudService',
    RoutingService: 'RoutingService',
    PSPExecutor: 'PSPExecutor',
    MetricsCollector: 'MetricsCollector',
    ThompsonSampler: 'ThompsonSampler',
    AuditService: 'AuditService',
    EncryptionService: 'EncryptionService',
    EventBus: 'EventBus'
};
