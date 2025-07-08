import { LoginForm } from "@/components/auth/login-form";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Auth | Gloo Work Portal",
    description: "Auth | Gloo Work Portal",
};

export default function AuthPage() {
    return (
        <div className="bg-background flex min-h-[80dvh] flex-col items-center justify-center gap-6 p-6 md:p-10">
            <div className="w-full max-w-sm">
                <LoginForm />
            </div>
        </div>
    );
}
