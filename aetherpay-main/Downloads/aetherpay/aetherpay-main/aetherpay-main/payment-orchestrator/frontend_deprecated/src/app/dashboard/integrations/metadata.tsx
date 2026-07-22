"use client";

import React from "react";
import {
    CreditCard,
    Apple,
    Smartphone,
    Shield,
    Zap,
    Globe,
    DollarSign,
    Lock,
    Cpu,
    Activity,
    Landmark,
    Banknote,
    QrCode,
    ShoppingCart
} from "lucide-react";

export interface IntegrationField {
    id: string;
    label: string;
    type: "text" | "password" | "select";
    placeholder?: string;
    required?: boolean;
    instruction?: string;
}

export interface IntegrationMetadata {
    id: string;
    name: string;
    type: "PROCESSOR" | "PAYMENT_METHOD" | "FRAUD" | "COMMERCE" | "BANKING";
    description: string;
    logo?: string;
    color?: string; // Hex color for the logo placeholder
    icon?: React.ReactNode; // Lucide icon fallback
    supportedMethods?: string[]; // VIS, MAS, AMX, APP, GOO, etc.
    fields: IntegrationField[];
    setupSteps: string[];
}

export const INTEGRATIONS: IntegrationMetadata[] = [
    // --- PROCESSORS ---
    {
        id: "adyen",
        name: "Adyen",
        type: "PROCESSOR",
        description: "Modern, end-to-end payments platform for mid-market and enterprise.",
        color: "#0ABF53",
        supportedMethods: ["VIS", "MAS", "AMX", "APP", "GOO", "IDL", "KLA"],
        fields: [
            { id: "api_key", label: "Merchant API Key", type: "password", placeholder: "AQEy...", required: true },
            { id: "merchant_account", label: "Merchant Account", type: "text", required: true }
        ],
        setupSteps: ["Developers > API credentials > Create new credential"]
    },
    {
        id: "stripe",
        name: "Stripe",
        type: "PROCESSOR",
        description: "Financial infrastructure for the internet.",
        color: "#635BFF",
        supportedMethods: ["VIS", "MAS", "AMX", "APP", "GOO", "ACH"],
        fields: [
            { id: "secret_key", label: "Secret Key", type: "password", required: true },
            { id: "publishable_key", label: "Publishable Key", type: "text", required: true }
        ],
        setupSteps: ["Developers > API keys"]
    },
    {
        id: "checkout_com",
        name: "Checkout.com",
        type: "PROCESSOR",
        description: "High-performance payments for global businesses.",
        color: "#000000",
        supportedMethods: ["VIS", "MAS", "AMX", "APP"],
        fields: [
            { id: "secret_key", label: "Secret Key", type: "password", required: true },
            { id: "public_key", label: "Public Key", type: "text", required: true }
        ],
        setupSteps: ["Settings > Channels"]
    },
    {
        id: "braintree",
        name: "Braintree",
        type: "PROCESSOR",
        description: "A PayPal service. Reach more buyers and drive higher conversion.",
        color: "#40C979", // Braintree green
        supportedMethods: ["VIS", "MAS", "AMX", "PAY", "VEN"],
        fields: [
            { id: "merchant_id", label: "Merchant ID", type: "text", required: true },
            { id: "public_key", label: "Public Key", type: "text", required: true },
            { id: "private_key", label: "Private Key", type: "password", required: true }
        ],
        setupSteps: ["Account > My User > API Keys"]
    },
    {
        id: "authorize_net",
        name: "Authorize.net",
        type: "PROCESSOR",
        description: "A Visa solution. Simplify payments and fight fraud.",
        color: "#F6C556",
        supportedMethods: ["VIS", "MAS", "AMX", "DIS"],
        fields: [
            { id: "api_login_id", label: "API Login ID", type: "text", required: true },
            { id: "transaction_key", label: "Transaction Key", type: "password", required: true }
        ],
        setupSteps: ["Account > Settings > API Credentials & Keys"]
    },
    {
        id: "cybersource",
        name: "Cybersource",
        type: "PROCESSOR",
        description: "Global payment management and security.",
        color: "#182C4F",
        supportedMethods: ["VIS", "MAS", "AMX"],
        fields: [
            { id: "merchant_id", label: "Merchant ID", type: "text", required: true },
            { id: "api_key", label: "API Key", type: "password", required: true }
        ],
        setupSteps: ["Business Center > Payment Configuration > Key Management"]
    },
    {
        id: "nmi",
        name: "NMI",
        type: "PROCESSOR",
        description: "The gateway that powers the world's best ISOs, ISVs and VARs.",
        color: "#E31837",
        supportedMethods: ["VIS", "MAS", "AMX"],
        fields: [
            { id: "security_key", label: "Security Key", type: "password", required: true }
        ],
        setupSteps: ["Options > Settings > Security Keys"]
    },
    {
        id: "bluesnap",
        name: "BlueSnap",
        type: "PROCESSOR",
        description: "All-in-one payment orchestration platform.",
        color: "#008CBA",
        supportedMethods: ["VIS", "MAS", "SEPA"],
        fields: [
            { id: "api_user", label: "API Username", type: "text", required: true },
            { id: "api_pass", label: "API Password", type: "password", required: true }
        ],
        setupSteps: ["Settings > API Settings"]
    },
    {
        id: "worldline",
        name: "Worldline",
        type: "PROCESSOR",
        description: "Secure payments and trusted transactions.",
        color: "#1F2656",
        supportedMethods: ["VIS", "MAS", "MAE"],
        fields: [{ id: "pspid", label: "PSPID", type: "text", required: true }],
        setupSteps: ["Configuration > Technical Information > Global Security Parameters"]
    },
    {
        id: "global_payments",
        name: "Global Payments",
        type: "PROCESSOR",
        description: "Technology-led, software-enabled payment services.",
        color: "#00AEEF",
        supportedMethods: ["VIS", "MAS", "AMX"],
        fields: [{ id: "app_id", label: "App ID", type: "text", required: true }],
        setupSteps: ["Developer Portal > My Apps"]
    },
    {
        id: "elavon",
        name: "Elavon",
        type: "PROCESSOR",
        description: "Secure and reliable payment processing.",
        color: "#00539B",
        supportedMethods: ["VIS", "MAS"],
        fields: [{ id: "merchant_id", label: "Merchant ID", type: "text", required: true }],
        setupSteps: ["Converge > Settings"]
    },
    {
        id: "fiserv",
        name: "Fiserv",
        type: "PROCESSOR",
        description: "Moving money and information in a way that moves the world.",
        color: "#FF6600",
        supportedMethods: ["VIS", "MAS", "PIN"],
        fields: [{ id: "api_key", label: "API Key", type: "password", required: true }],
        setupSteps: ["Commerce Hub > Settings"]
    },
    {
        id: "chase",
        name: "Chase/WePay",
        type: "PROCESSOR",
        description: "Payment solutions from JPMorgan Chase.",
        color: "#117ACA",
        supportedMethods: ["VIS", "MAS"],
        fields: [{ id: "account_id", label: "Account ID", type: "text", required: true }],
        setupSteps: ["Developer Dashboard > API Keys"]
    },
    {
        id: "barclaycard",
        name: "Barclaycard",
        type: "PROCESSOR",
        description: "Payments for business from Barclays.",
        color: "#00AEEF",
        supportedMethods: ["VIS", "MAS"],
        fields: [{ id: "client_id", label: "Client ID", type: "text", required: true }],
        setupSteps: ["Smartpay Dashboard"]
    },
    {
        id: "bambora",
        name: "Bambora",
        type: "PROCESSOR",
        description: "Payment processing made easy.",
        color: "#5433FF",
        supportedMethods: ["VIS", "MAS"],
        fields: [{ id: "merchant_id", label: "Merchant ID", type: "text", required: true }],
        setupSteps: ["Backoffice > API"]
    },
    {
        id: "peach_payments",
        name: "Peach Payments",
        type: "PROCESSOR",
        description: "Simple, seamless and secure payments for Africa.",
        color: "#FF725E",
        supportedMethods: ["VIS", "MAS", "EFT"],
        fields: [{ id: "access_token", label: "Access Token", type: "password", required: true }],
        setupSteps: ["Console > Developers"]
    },
    {
        id: "dlocal",
        name: "dLocal",
        type: "PROCESSOR",
        description: "Payments across emerging markets.",
        color: "#000000",
        supportedMethods: ["VIS", "MAS", "PIX", "BOLETO"],
        fields: [{ id: "x_login", label: "X-Login", type: "text", required: true }],
        setupSteps: ["Merchant Dashboard > Integration"]
    },
    {
        id: "ebanx",
        name: "Ebanx",
        type: "PROCESSOR",
        description: "Bridges the gap between global businesses and Latin American customers.",
        color: "#0055FF",
        supportedMethods: ["VIS", "MAS", "PIX"],
        fields: [{ id: "integration_key", label: "Integration Key", type: "password", required: true }],
        setupSteps: ["Dashboard > Account > Integration"]
    },
    {
        id: "rapyd",
        name: "Rapyd",
        type: "PROCESSOR",
        description: "Global Fintech as a Service.",
        color: "#4C3CE8",
        supportedMethods: ["VIS", "MAS", "BANK"],
        fields: [
            { id: "access_key", label: "Access Key", type: "text", required: true },
            { id: "secret_key", label: "Secret Key", type: "password", required: true }
        ],
        setupSteps: ["Client Portal > Developers"]
    },
    {
        id: "airwallex",
        name: "Airwallex",
        type: "PROCESSOR",
        description: "Global financial platform for modern businesses.",
        color: "#635BFF",
        supportedMethods: ["VIS", "MAS"],
        fields: [{ id: "client_id", label: "Client ID", type: "text", required: true }],
        setupSteps: ["Account > API"]
    },
    {
        id: "mollie",
        name: "Mollie",
        type: "PROCESSOR",
        description: "Effortless payments for Europe.",
        color: "#273444",
        supportedMethods: ["IDEAL", "SOFORT", "BAN", "VIS", "MAS"],
        fields: [{ id: "api_key", label: "API Key", type: "password", required: true }],
        setupSteps: ["Dashboard > Developers > API Keys"]
    },
    {
        id: "payu",
        name: "PayU",
        type: "PROCESSOR",
        description: "Leading financial services provider in growth markets.",
        color: "#A4C639",
        supportedMethods: ["VIS", "MAS", "UPI"],
        fields: [{ id: "merchant_key", label: "Merchant Key", type: "text", required: true }],
        setupSteps: ["Dashboard > Settings"]
    },

    // --- PAYMENT METHODS ---
    {
        id: "paypal",
        name: "PayPal",
        type: "PAYMENT_METHOD",
        description: "The faster, safer way to send money, make an online payment.",
        color: "#003087",
        icon: <DollarSign className="w-5 h-5 text-white" />,
        supportedMethods: ["PAY"],
        fields: [
            { id: "client_id", label: "Client ID", type: "text", required: true },
            { id: "secret", label: "Secret", type: "password", required: true }
        ],
        setupSteps: ["Developer Dashboard > My Apps & Credentials"]
    },
    {
        id: "klarna",
        name: "Klarna",
        type: "PAYMENT_METHOD",
        description: "Smoooth payments. Buy now, pay later.",
        color: "#FFB3C7",
        supportedMethods: ["BNPL"],
        fields: [{ id: "uid", label: "UID", type: "text", required: true }],
        setupSteps: ["Settings > Credentials"]
    },
    {
        id: "afterpay",
        name: "Afterpay",
        type: "PAYMENT_METHOD",
        description: "Shop now. Pay over time.",
        color: "#B2FCE4",
        supportedMethods: ["BNPL"],
        fields: [{ id: "merchant_id", label: "Merchant ID", type: "text", required: true }],
        setupSteps: ["Clearpay/Afterpay Hub > Settings"]
    },
    {
        id: "affirm",
        name: "Affirm",
        type: "PAYMENT_METHOD",
        description: "Pay at your own pace.",
        color: "#4a4af4",
        supportedMethods: ["BNPL"],
        fields: [{ id: "public_key", label: "Public Key", type: "text", required: true }],
        setupSteps: ["Merchant Portal > API Keys"]
    },
    {
        id: "alipay",
        name: "Alipay",
        type: "PAYMENT_METHOD",
        description: "World's leading digital payment platform.",
        color: "#1677FF",
        icon: <QrCode className="w-5 h-5 text-white" />,
        supportedMethods: ["QR"],
        fields: [{ id: "app_id", label: "App ID", type: "text", required: true }],
        setupSteps: ["Ant Financial Merchant Center"]
    },
    {
        id: "wechat_pay",
        name: "WeChat Pay",
        type: "PAYMENT_METHOD",
        description: "Payment feature integrated into the WeChat app.",
        color: "#09B83E",
        icon: <QrCode className="w-5 h-5 text-white" />,
        supportedMethods: ["QR"],
        fields: [{ id: "mch_id", label: "Merchant ID", type: "text", required: true }],
        setupSteps: ["WeChat Pay Merchant Platform"]
    },
    {
        id: "sezzle",
        name: "Sezzle",
        type: "PAYMENT_METHOD",
        description: "Payment solution that increases sales and basket sizes.",
        color: "#390F78",
        supportedMethods: ["BNPL"],
        fields: [{ id: "public_key", label: "Public Key", type: "text", required: true }],
        setupSteps: ["Merchant Dashboard"]
    },
    {
        id: "zip",
        name: "Zip",
        type: "PAYMENT_METHOD",
        description: "Own it now, pay later.",
        color: "#AA8FFF",
        supportedMethods: ["BNPL"],
        fields: [{ id: "api_key", label: "API Key", type: "password", required: true }],
        setupSteps: ["Merchant Portal"]
    },
    {
        id: "giropay",
        name: "Giropay",
        type: "PAYMENT_METHOD",
        description: "Germany's favorite online payment method.",
        color: "#001D45",
        icon: <Landmark className="w-5 h-5 text-white" />,
        supportedMethods: ["BANK"],
        fields: [],
        setupSteps: ["Via Processor (Adyen, Stripe)"]
    },
    {
        id: "ideal",
        name: "iDEAL",
        type: "PAYMENT_METHOD",
        description: "Most popular Dutch payment method.",
        color: "#CC0066",
        icon: <Landmark className="w-5 h-5 text-white" />,
        supportedMethods: ["BANK"],
        fields: [],
        setupSteps: ["Via Processor (Mollie, Adyen)"]
    },
    {
        id: "sofort",
        name: "Sofort",
        type: "PAYMENT_METHOD",
        description: "Direct bank transfer payment method.",
        color: "#F2826F",
        supportedMethods: ["BANK"],
        fields: [],
        setupSteps: ["Via Processor"]
    },
    {
        id: "bancontact",
        name: "Bancontact",
        type: "PAYMENT_METHOD",
        description: "Belgian market leader in electronic payments.",
        color: "#002F6C",
        supportedMethods: ["BANK"],
        fields: [],
        setupSteps: ["Via Processor"]
    },
    {
        id: "eps",
        name: "EPS",
        type: "PAYMENT_METHOD",
        description: "Secure online payments for Austria.",
        color: "#D7182A",
        supportedMethods: ["BANK"],
        fields: [],
        setupSteps: ["Via Processor"]
    },
    {
        id: "przelewy24",
        name: "Przelewy24",
        type: "PAYMENT_METHOD",
        description: "Most popular Polish payment method.",
        color: "#A2C618",
        supportedMethods: ["BANK"],
        fields: [],
        setupSteps: ["Via Processor"]
    },
    {
        id: "multibanco",
        name: "Multibanco",
        type: "PAYMENT_METHOD",
        description: "Portuguese payment network.",
        color: "#464646",
        supportedMethods: ["ATM"],
        fields: [],
        setupSteps: ["Via Processor"]
    },
    {
        id: "blik",
        name: "BLIK",
        type: "PAYMENT_METHOD",
        description: "Mobile payment system in Poland.",
        color: "#000000",
        supportedMethods: ["MOB"],
        fields: [],
        setupSteps: ["Via Processor"]
    },
    {
        id: "trustly",
        name: "Trustly",
        type: "PAYMENT_METHOD",
        description: "Online banking payments.",
        color: "#0F3D3E",
        supportedMethods: ["BANK"],
        fields: [{ id: "username", label: "Username", type: "text", required: true }],
        setupSteps: ["Trustly Backoffice"]
    },
    {
        id: "apple_pay",
        name: "Apple Pay",
        type: "PAYMENT_METHOD",
        description: "The modern, secure way to pay on Apple devices.",
        color: "#000000",
        icon: <Apple className="w-5 h-5 text-white" />,
        supportedMethods: ["APP"],
        fields: [],
        setupSteps: ["Via Processor"]
    },
    {
        id: "google_pay",
        name: "Google Pay",
        type: "PAYMENT_METHOD",
        description: "Faster, safer way to pay.",
        color: "#4285F4",
        icon: <Smartphone className="w-5 h-5 text-white" />,
        supportedMethods: ["GOO"],
        fields: [],
        setupSteps: ["Via Processor"]
    },

    // --- FRAUD / RISK ---
    {
        id: "sift",
        name: "Sift",
        type: "FRAUD",
        description: "Digital trust and safety.",
        color: "#FDB913",
        icon: <Shield className="w-5 h-5 text-black" />,
        fields: [{ id: "api_key", label: "API Key", type: "password", required: true }],
        setupSteps: ["Console > Settings > API Keys"]
    },
    {
        id: "signifyd",
        name: "Signifyd",
        type: "FRAUD",
        description: "Commerce protection platform.",
        color: "#00C755",
        fields: [{ id: "api_key", label: "API Key", type: "password", required: true }],
        setupSteps: ["Store Settings > API"]
    },
    {
        id: "riskified",
        name: "Riskified",
        type: "FRAUD",
        description: "Fraud management solution.",
        color: "#2C2B59",
        fields: [{ id: "shop_url", label: "Shop URL", type: "text", required: true }],
        setupSteps: ["Account Settings"]
    },
    {
        id: "kount",
        name: "Kount",
        type: "FRAUD",
        description: "Fraud prevention and digital identity.",
        color: "#00AEEF",
        fields: [{ id: "merchant_id", label: "Merchant ID", type: "text", required: true }],
        setupSteps: ["Agent Web Console"]
    },
    {
        id: "feedzai",
        name: "Feedzai",
        type: "FRAUD",
        description: "Fighting financial crime with AI.",
        color: "#272D3B",
        fields: [{ id: "api_key", label: "API Key", type: "password", required: true }],
        setupSteps: ["Feedzai Dashboard"]
    },
    {
        id: "socure",
        name: "Socure",
        type: "FRAUD",
        description: "Predictive analytics platform for digital identity.",
        color: "#3E49F1",
        fields: [{ id: "sdk_key", label: "SDK Key", type: "text", required: true }],
        setupSteps: ["Admin Dashboard"]
    },
    {
        id: "id_me",
        name: "ID.me",
        type: "FRAUD",
        description: "Secure identity verification.",
        color: "#1F4E4A",
        fields: [{ id: "client_id", label: "Client ID", type: "text", required: true }],
        setupSteps: ["Developer Portal"]
    },
    {
        id: "forter",
        name: "Forter",
        type: "FRAUD",
        description: "Real-time decisioning to eliminate fraud.",
        color: "#F7444E",
        fields: [
            { id: "site_id", label: "Site ID", type: "text", required: true },
            { id: "secret_key", label: "Secret Key", type: "password", required: true }
        ],
        setupSteps: ["Portal > Site Settings"]
    },

    // --- OTHER ---
    {
        id: "taxjar",
        name: "TaxJar",
        type: "COMMERCE",
        description: "Sales tax automation.",
        color: "#2C3E50",
        fields: [{ id: "api_token", label: "API Token", type: "password", required: true }],
        setupSteps: ["Account > API Tokens"]
    },
    {
        id: "avalara",
        name: "Avalara",
        type: "COMMERCE",
        description: "Tax compliance done right.",
        color: "#FF6600",
        fields: [{ id: "account_number", label: "Account Number", type: "text", required: true }],
        setupSteps: ["Settings > License Keys"]
    },
    {
        id: "plaid",
        name: "Plaid",
        type: "BANKING",
        description: "Connect your users' bank accounts.",
        color: "#000000",
        icon: <Landmark className="w-5 h-5 text-white" />,
        fields: [{ id: "client_id", label: "Client ID", type: "text", required: true }],
        setupSteps: ["Dashboard > Keys"]
    },
    {
        id: "truelayer",
        name: "TrueLayer",
        type: "BANKING",
        description: "Open banking platform.",
        color: "#FF5F00",
        fields: [{ id: "client_id", label: "Client ID", type: "text", required: true }],
        setupSteps: ["Console > Settings"]
    }
];

export function ProviderLogo({ id, size = "md" }: { id: string, size?: "sm" | "md" | "lg" }) {
    const s = size === "sm" ? "h-8 w-8 text-xs" : size === "lg" ? "h-16 w-16 text-xl" : "h-12 w-12 text-sm";

    // Find metadata
    const meta = INTEGRATIONS.find(i => i.id === id);
    const bgColor = meta?.color || "#64748b";

    return (
        <div
            className={`${s} rounded-2xl shadow-sm flex items-center justify-center font-black text-white shrink-0 overflow-hidden relative`}
            style={{ backgroundColor: bgColor }}
        >
            {meta?.icon ? meta.icon : (
                <span>{meta?.name ? meta.name.substring(0, 2).toUpperCase() : id.substring(0, 2).toUpperCase()}</span>
            )}

            {/* Gloss effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
        </div>
    );
}

export function MethodIcon({ method }: { method: string }) {
    const icons: Record<string, React.ReactNode> = {
        "VIS": <CreditCard className="w-full h-full text-blue-600" />,
        "MAS": <CreditCard className="w-full h-full text-rose-500" />,
        "AMX": <CreditCard className="w-full h-full text-emerald-600" />,
        "APP": <Apple className="w-full h-full" />,
        "GOO": <Smartphone className="w-full h-full text-blue-500" />,
        "IDL": <Banknote className="w-full h-full text-pink-600" />,
        "ACH": <Landmark className="w-full h-full text-slate-600" />,
        "BNPL": <ShoppingCart className="w-full h-full text-purple-500" />
    };

    return (
        <div className="w-5 h-5 p-0.5" title={method}>
            {icons[method] || <Zap className="w-full h-full text-slate-400" />}
        </div>
    );
}
