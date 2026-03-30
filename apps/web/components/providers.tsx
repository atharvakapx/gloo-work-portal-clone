"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import * as React from "react";
import { AuthProvider } from "./auth-provider";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
        },
    },
});

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <NextThemesProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            enableColorScheme
        >
            <QueryClientProvider client={queryClient}>
                <NuqsAdapter>
                    <AuthProvider>{children}</AuthProvider>
                </NuqsAdapter>
            </QueryClientProvider>
        </NextThemesProvider>
    );
}
