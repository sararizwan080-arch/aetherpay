import { EventEmitter } from 'events';

class AetherPayEventBus extends EventEmitter { }

// Singleton instance
export const eventBus = new AetherPayEventBus();

export const EVENTS = {
    TRANSACTION_CREATED: 'transaction:created',
    PAYMENT_PROCESSED: 'payment:processed',
    PAYMENT_FAILED: 'payment:failed',
    SYSTEM_ALERT: 'system:alert',
    WEBHOOK_SENT: 'webhook:sent'
};

export interface PaymentEventPayload {
    id: string;
    merchantId: string;
    psp?: string;
    status: string;
    amount: number;
    currency: string;
    latency?: number;
    timestamp: Date;
    metadata?: any;
}
