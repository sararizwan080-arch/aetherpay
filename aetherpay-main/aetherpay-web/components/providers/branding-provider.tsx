"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
// import { useSession } from "next-auth/react";

interface BrandingContextType {
    brandName: string;
    logoUrl: string | null;
    primaryColor: string;
    accentColor: string;
    loading: boolean;
    setPrimaryColor: (color: string) => void;
    setAccentColor: (color: string) => void;
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined);

export function BrandingProvider({ children }: { children: React.ReactNode }) {
    // const { data: session } = useSession();
    // Temporary mock to debug invariant error
    const session = { user: null };
    const [branding, setBranding] = useState<Omit<BrandingContextType, 'setPrimaryColor' | 'setAccentColor'>>({
        brandName: "AETHER",
        logoUrl: null,
        primaryColor: "#6366f1",
        accentColor: "#f59e0b",
        loading: true,
    });

    useEffect(() => {
        // if (session?.user) {
        //     fetchBranding();
        // } else {
        setBranding(prev => ({ ...prev, loading: false }));
        // }
    }, [/*session*/]);

    const fetchBranding = async () => {
        try {
            const res = await fetch("/api/merchant/branding");
            if (res.ok) {
                const data = await res.json();
                setBranding({
                    brandName: data.brandName || "AETHER",
                    logoUrl: data.logoUrl,
                    primaryColor: data.primaryColor || "#6366f1",
                    accentColor: data.accentColor || "#f59e0b",
                    loading: false,
                });

                // Inject CSS Variables
                updateThemeVariables(data.primaryColor || "#6366f1", data.accentColor || "#f59e0b");
            }
        } catch (err) {
            console.error("Failed to fetch branding", err);
            setBranding(prev => ({ ...prev, loading: false }));
        }
    };

    const updateThemeVariables = (primary: string, accent: string) => {
        if (typeof document === "undefined") return;

        const root = document.documentElement;
        root.style.setProperty("--brand-primary", primary);
        root.style.setProperty("--brand-accent", accent);

        // Also generate some shades if needed, but for now just the basics
        root.style.setProperty("--brand-primary-hover", adjustColor(primary, -20));
    };

    // Helper to darken/lighten hex colors
    const adjustColor = (hex: string, amt: number) => {
        let usePound = false;
        if (hex[0] === "#") {
            hex = hex.slice(1);
            usePound = true;
        }
        const num = parseInt(hex, 16);
        let r = (num >> 16) + amt;
        if (r > 255) r = 255; else if (r < 0) r = 0;
        let b = ((num >> 8) & 0x00FF) + amt;
        if (b > 255) b = 255; else if (b < 0) b = 0;
        let g = (num & 0x0000FF) + amt;
        if (g > 255) g = 255; else if (g < 0) g = 0;
        return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16);
    };

    const setPrimaryColor = useCallback((color: string) => {
        setBranding(prev => ({ ...prev, primaryColor: color }));
        updateThemeVariables(color, branding.accentColor);
    }, [branding.accentColor]);

    const setAccentColor = useCallback((color: string) => {
        setBranding(prev => ({ ...prev, accentColor: color }));
        updateThemeVariables(branding.primaryColor, color);
    }, [branding.primaryColor]);

    return (
        <BrandingContext.Provider value={{ ...branding, setPrimaryColor, setAccentColor }}>
            {children}
        </BrandingContext.Provider>
    );
}

export const useBranding = () => {
    const context = useContext(BrandingContext);
    if (!context) throw new Error("useBranding must be used within BrandingProvider");
    return context;
};
