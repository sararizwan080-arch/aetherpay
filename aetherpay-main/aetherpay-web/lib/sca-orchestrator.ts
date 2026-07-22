import { AdapterResponse } from "./adapters/base-adapter";

export class SCAOrchestrator {
    /**
     * Determines if a payment response requires secondary authentication (3DS).
     */
    static requiresSCA(response: AdapterResponse): boolean {
        return !!response.nextAction;
    }

    /**
     * Normalizes a PSP-specific challenge into a unified AetherPay Challenge Frame.
     */
    static getChallengeFrame(response: AdapterResponse) {
        if (!response.nextAction) return null;

        return {
            type: response.nextAction.type,
            url: response.nextAction.url,
            method: response.nextAction.method || "GET",
            data: response.nextAction.data || {},
            instruction: "Please complete the security challenge from your bank to authorize this payment."
        };
    }
}
