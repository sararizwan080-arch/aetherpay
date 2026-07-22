import axios from "axios";

// Default to localhost:3001 if env var not set
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

export interface PaymentRequest {
    amount: number;
    currency: string;
    description?: string;
    paymentMethod?: string;
    merchantId?: string; // Optional if inferred from auth
    metadata?: any;
    // Add other fields as needed matching backend schema
}

export const PaymentAPI = {
    /**
     * Process a payment via the backend API.
     * Replaces direct DB access in PaymentService.process.
     */
    async process(data: PaymentRequest) {
        const response = await api.post("/payments", data);
        return response.data;
    },

    /**
     * Retrieve transaction details.
     */
    async getTransaction(id: string) {
        const response = await api.get(`/payments/${id}`);
        return response.data;
    },

    /**
     * Process a refund.
     */
    async refund(transactionId: string, amount: number, reason?: string) {
        const response = await api.post(`/payments/${transactionId}/refund`, { amount, reason });
        return response.data;
    }
};
