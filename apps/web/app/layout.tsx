import { Header } from "@/components/common/header";
import { Providers } from "@/components/providers";
import { Toaster } from "@gloo-work-portal/ui/components/sonner";
import "@gloo-work-portal/ui/globals.css";
import "@gloo-work-portal/ui/styles/text-editor.css";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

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
                    <Toaster />
                </Providers>
            </body>
        </html>
    );
}
