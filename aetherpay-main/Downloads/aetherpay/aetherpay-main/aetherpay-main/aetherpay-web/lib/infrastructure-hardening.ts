export class MessageQueue {
    private static queue: any[] = [];

    /**
     * Pushes a task to the persistent async mesh.
     * In production, this would use Redis/RabbitMQ.
     */
    static async enqueue(topic: string, payload: any) {
        console.log(`MQ: Enqueuing [${topic}]...`);
        this.queue.push({ topic, payload, timestamp: new Date() });

        // Background processing
        void this.process(topic, payload);
    }

    private static async process(topic: string, payload: any) {
        // Simulate background task execution
        console.log(`MQ: Successfully processed [${topic}]`);
    }
}

export class CircuitBreaker {
    private static states: Map<string, "CLOSED" | "OPEN" | "HALF"> = new Map();
    private static failureCounts: Map<string, number> = new Map();
    private static readonly THRESHOLD = 3;

    /**
     * Protects a PSP connection from cascading failures.
     */
    static async execute(pspId: string, action: () => Promise<any>) {
        const state = this.states.get(pspId) || "CLOSED";

        if (state === "OPEN") {
            console.warn(`CircuitBreaker: [${pspId}] is OPEN. Blocking request.`);
            throw new Error("COMM_FAIL_CIRCUIT_OPEN");
        }

        try {
            const result = await action();
            this.onSuccess(pspId);
            return result;
        } catch (err: any) {
            this.onFailure(pspId);
            throw err;
        }
    }

    private static onFailure(pspId: string) {
        const count = (this.failureCounts.get(pspId) || 0) + 1;
        this.failureCounts.set(pspId, count);

        if (count >= this.THRESHOLD) {
            console.error(`CircuitBreaker: [${pspId}] reached failure threshold. OPENING circuit.`);
            this.states.set(pspId, "OPEN");

            // Auto-reset attempt after 30 seconds
            setTimeout(() => {
                console.log(`CircuitBreaker: [${pspId}] attempting HALF-OPEN reset...`);
                this.states.set(pspId, "HALF");
                this.failureCounts.set(pspId, 0);
            }, 30000);
        }
    }

    private static onSuccess(pspId: string) {
        this.failureCounts.set(pspId, 0);
        this.states.set(pspId, "CLOSED");
    }
}
