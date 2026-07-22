import { StripeAdapter } from "./stripe";
import { CheckoutAdapter } from "./checkout";
import { AdyenAdapter } from "./adyen";
import { FintectureAdapter } from "./fintecture";
import { Shift4Adapter } from "./shift4";
import { DLocalAdapter } from "./dlocal";
import { EmerchantpayAdapter } from "./emerchantpay";
import { NMIAdapter } from "./nmi";
import { BraintreeAdapter } from "./braintree";
import { WorldpayAdapter } from "./worldpay";
import { BaseAdapter } from "./base-adapter";

export class AdapterFactory {
    /**
     * Creates an instance of the specific PSP adapter based on the type.
     */
    static getAdapter(pspType: string, credentials: Record<string, string>): BaseAdapter {
        console.log(`AdapterFactory: Creating adapter for type: ${pspType}`);

        const type = pspType.toUpperCase();

        switch (type) {
            case "STRIPE":
                return new StripeAdapter(credentials as any);

            case "CHECKOUT":
                return new CheckoutAdapter(credentials as any);

            case "ADYEN":
                return new AdyenAdapter(credentials as any);

            case "FINTECTURE":
                return new FintectureAdapter(credentials as any);

            case "SHIFT4":
                return new Shift4Adapter(credentials as any);

            case "DLOCAL":
                return new DLocalAdapter(credentials as any);

            case "EMERCHANTPAY":
                return new EmerchantpayAdapter(credentials as any);

            case "NMI":
                return new NMIAdapter(credentials as any);

            case "BRAINTREE":
            case "PAYPAL":
                return new BraintreeAdapter(credentials as any);

            case "WORLDPAY":
                return new WorldpayAdapter(credentials as any);

            default:
                throw new Error(`Unsupported PSP Type: ${pspType}`);
        }
    }

    /**
     * Get list of all supported PSP types
     */
    static getSupportedPSPs(): string[] {
        return [
            "STRIPE",
            "CHECKOUT",
            "ADYEN",
            "FINTECTURE",
            "SHIFT4",
            "DLOCAL",
            "EMERCHANTPAY",
            "NMI",
            "BRAINTREE",
            "WORLDPAY",
        ];
    }

    /**
     * Get PSP metadata for UI display
     */
    static getPSPMetadata(): Array<{
        id: string;
        name: string;
        logo: string;
        regions: string[];
        features: string[];
    }> {
        return [
            {
                id: "STRIPE",
                name: "Stripe",
                logo: "/psp/stripe.svg",
                regions: ["Global"],
                features: ["Cards", "Apple Pay", "Google Pay", "SEPA", "ACH"],
            },
            {
                id: "ADYEN",
                name: "Adyen",
                logo: "/psp/adyen.svg",
                regions: ["Global"],
                features: ["Cards", "Apple Pay", "Google Pay", "iDEAL", "Klarna"],
            },
            {
                id: "CHECKOUT",
                name: "Checkout.com",
                logo: "/psp/checkout.svg",
                regions: ["Global"],
                features: ["Cards", "Apple Pay", "Google Pay", "Pix"],
            },
            {
                id: "BRAINTREE",
                name: "Braintree (PayPal)",
                logo: "/psp/braintree.svg",
                regions: ["Global"],
                features: ["Cards", "PayPal", "Venmo", "Apple Pay", "Google Pay"],
            },
            {
                id: "WORLDPAY",
                name: "Worldpay",
                logo: "/psp/worldpay.svg",
                regions: ["Global"],
                features: ["Cards", "Apple Pay", "Google Pay", "Alipay"],
            },
            {
                id: "EMERCHANTPAY",
                name: "eMerchantPay",
                logo: "/psp/emerchantpay.svg",
                regions: ["Europe", "Asia"],
                features: ["Cards", "Bank Transfers", "High-Risk"],
            },
            {
                id: "DLOCAL",
                name: "dLocal",
                logo: "/psp/dlocal.svg",
                regions: ["LATAM", "Africa", "Asia"],
                features: ["Cards", "Pix", "Boleto", "Local Methods"],
            },
            {
                id: "NMI",
                name: "NMI",
                logo: "/psp/nmi.svg",
                regions: ["North America"],
                features: ["Cards", "ACH", "eCheck"],
            },
            {
                id: "SHIFT4",
                name: "Shift4",
                logo: "/psp/shift4.svg",
                regions: ["North America", "Europe"],
                features: ["Cards", "POS", "Mobile"],
            },
            {
                id: "FINTECTURE",
                name: "Fintecture",
                logo: "/psp/fintecture.svg",
                regions: ["Europe"],
                features: ["Open Banking", "Instant SEPA"],
            },
        ];
    }
}
