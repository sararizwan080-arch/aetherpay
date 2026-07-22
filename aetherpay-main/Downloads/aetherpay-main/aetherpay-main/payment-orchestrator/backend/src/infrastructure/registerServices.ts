import { Container, TYPES } from './Container';
import { fraudService } from '../services/risk/fraudService';
import { routingService } from '../services/routing/routingService';
import { PSPExecutor } from '../services/payment/PSPExecutor';
import { metricsCollector } from '../services/infrastructure/metricsCollector';
import { thompsonSampler } from '../services/routing/thompsonSampler';
import AuditService from '../services/risk/auditService';
import encryptionService from '../services/security/encryptionService';
import { CircuitBreaker } from '../services/risk/circuitBreaker';

// Adapter Registry & Adapters
import { adapterRegistry } from '../services/payment/AdapterRegistry';
import { StripeAdapter } from '../services/payment/StripeAdapter';
import { MollieAdapter } from '../services/payment/MollieAdapter';
import { DLocalAdapter } from '../services/payment/DLocalAdapter';
import { PaypalAdapter } from '../services/payment/PaypalAdapter';

/**
 * Bootstraps the DI container with platform services
 */
export function registerServices() {
    Container.register(TYPES.FraudService, fraudService);
    Container.register(TYPES.RoutingService, routingService);
    Container.register(TYPES.PSPExecutor, new PSPExecutor(new CircuitBreaker()));
    Container.register(TYPES.MetricsCollector, metricsCollector);
    Container.register(TYPES.ThompsonSampler, thompsonSampler);
    Container.register(TYPES.AuditService, AuditService);
    Container.register(TYPES.EncryptionService, encryptionService);

    // Register PSP Adapters (OCP)
    adapterRegistry.register('stripe', StripeAdapter);
    adapterRegistry.register('mollie', MollieAdapter);
    adapterRegistry.register('dlocal', DLocalAdapter);
    adapterRegistry.register('paypal', PaypalAdapter);
}
