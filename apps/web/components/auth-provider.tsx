"use client";

import { useSession } from "@/lib/auth";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();

    const { data: session, isPending } = useSession();

    useEffect(() => {
        if (!isPending) {
            if (session && pathname === "/") {
                router.push("/dashboard");
            }

            if (!session) {
                router.push("/");
            }
        }
    }, [isPending, session]); // eslint-disable-line react-hooks/exhaustive-deps

    if (isPending && pathname !== "/") {
        return (
            <div className="fixed inset-0 z-50">
                <div className="flex h-full w-full items-center justify-center">
                    <Spinner />
                </div>
            </div>
        );
    }

    if (session || pathname === "/") {
        return children;
    }

    return null;
}
