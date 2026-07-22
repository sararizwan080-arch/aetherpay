import { Container, TYPES } from './Container';
import { fraudService } from '../services/fraudService';
import { routingService } from '../services/routingService';
import { PSPExecutor } from '../services/payment/PSPExecutor';
import { metricsCollector } from '../services/metricsCollector';
import { thompsonSampler } from '../services/thompsonSampler';
import AuditService from '../services/auditService';
import encryptionService from '../services/encryptionService';

/**
 * Bootstraps the DI container with platform services
 */
export function registerServices() {
    Container.register(TYPES.FraudService, fraudService);
    Container.register(TYPES.RoutingService, routingService);
    Container.register(TYPES.PSPExecutor, new PSPExecutor());
    Container.register(TYPES.MetricsCollector, metricsCollector);
    Container.register(TYPES.ThompsonSampler, thompsonSampler);
    Container.register(TYPES.AuditService, AuditService);
    Container.register(TYPES.EncryptionService, encryptionService);
}
