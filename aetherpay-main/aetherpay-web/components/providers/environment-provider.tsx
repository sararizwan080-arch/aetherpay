"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

type Environment = "live" | "sandbox";

interface EnvironmentContextType {
    environment: Environment;
    setEnvironment: (env: Environment) => void;
    isSandbox: boolean;
}

const EnvironmentContext = createContext<EnvironmentContextType | undefined>(undefined);

export function EnvironmentProvider({ children }: { children: React.ReactNode }) {
    const [environment, setEnvState] = useState<Environment>("live");

    // Persist preference in localStorage
    useEffect(() => {
        const saved = localStorage.getItem("aetherpay_env") as Environment;
        if (saved && (saved === "live" || saved === "sandbox")) {
            setEnvState(saved);
        }
    }, []);

    const setEnvironment = (env: Environment) => {
        setEnvState(env);
        localStorage.setItem("aetherpay_env", env);
    };

    return (
        <EnvironmentContext.Provider
            value={{
                environment,
                setEnvironment,
                isSandbox: environment === "sandbox"
            }}
        >
            {children}
        </EnvironmentContext.Provider>
    );
}

export function useEnvironment() {
    const context = useContext(EnvironmentContext);
    if (context === undefined) {
        throw new Error("useEnvironment must be used within an EnvironmentProvider");
    }
    return context;
}
