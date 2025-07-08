import { Geist, Geist_Mono } from "next/font/google";

import { Header } from "@/components/common/header";
import { Providers } from "@/components/providers";
import "@gloo-work-portal/ui/globals.css";
import type { Metadata } from "next";

const fontSans = Geist({
    subsets: ["latin"],
    variable: "--font-sans",
});

const fontMono = Geist_Mono({
    subsets: ["latin"],
    variable: "--font-mono",
});

export const metadata: Metadata = {
    title: "Gloo Work Portal",
    description: "Gloo Work Portal",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body
                className={`${fontSans.variable} ${fontMono.variable} font-sans antialiased`}
            >
                <Providers>
                    <Header />
                    {children}
                </Providers>
            </body>
        </html>
    );
}
