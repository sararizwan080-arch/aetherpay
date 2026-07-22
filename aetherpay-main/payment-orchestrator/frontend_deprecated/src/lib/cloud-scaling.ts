export interface CloudRegion {
    provider: "AWS" | "GCP" | "AZURE";
    region: string;
    load: number; // 0-100
    costPerTx: number;
    latency: number; // ms
}

export class CloudScalingService {
    private static regions: CloudRegion[] = [
        { provider: "AWS", region: "us-east-1", load: 42, costPerTx: 0.001, latency: 45 },
        { provider: "GCP", region: "europe-west1", load: 12, costPerTx: 0.0008, latency: 120 },
        { provider: "AWS", region: "ap-southeast-1", load: 88, costPerTx: 0.0012, latency: 310 }
    ];

    /**
     * Recommends the optimal region for the next transaction block 
     * based on real-time load, cost, and latency.
     */
    static getOptimalRegion(): CloudRegion {
        return this.regions.reduce((prev, curr) => {
            // Weighted scoring: 50% Latency, 30% Load, 20% Cost
            const prevScore = (prev.latency * 0.5) + (prev.load * 0.3) + (1 / prev.costPerTx * 0.2);
            const currScore = (curr.latency * 0.5) + (curr.load * 0.3) + (1 / curr.costPerTx * 0.2);

            return currScore < prevScore ? curr : prev;
        });
    }

    /**
     * Simulates an auto-scaling event in response to high traffic.
     */
    static async triggerScaleUp(provider: "AWS" | "GCP") {
        console.log(`CloudScaling: High load detected on ${provider}. Initializing new cluster nodes...`);
        // Simulate infra-as-code execution
        return {
            event: "SCALE_UP",
            provider,
            nodesAdded: 5,
            timestamp: new Date()
        };
    }

    /**
     * Returns current global cloud health mapping.
     */
    static getGlobalHealth() {
        return this.regions.map(r => ({
            ...r,
            status: r.load > 90 ? "CRITICAL" : r.load > 70 ? "WARNING" : "HEALTHY"
        }));
    }
}
