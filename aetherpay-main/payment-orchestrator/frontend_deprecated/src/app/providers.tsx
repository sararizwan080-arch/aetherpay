"use client";

import React from "react";
import { SessionProvider } from "next-auth/react";
import { BrandingProvider } from "@/components/providers/branding-provider";
import { EnvironmentProvider } from "@/components/providers/environment-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <EnvironmentProvider>
                <BrandingProvider>
                    <ThemeProvider
                        attribute="class"
                        defaultTheme="dark"
                        enableSystem
                        disableTransitionOnChange
                    >
                        {children}
                    </ThemeProvider>
                </BrandingProvider>
            </EnvironmentProvider>
        </SessionProvider>
    );
}
