"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { useRouter } from "next/navigation";

export default function NotAccessiblePage() {
    const router = useRouter();
    return (
        <div className="bg-background flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-md flex-col justify-center gap-4 text-center">
                <div className="text-primary mx-auto h-12 w-12" />

                <h1 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                    Access Restricted
                </h1>

                <p className="text-muted-foreground">
                    You don’t have permission to view this page.
                    <br />
                    If you believe this is a mistake, please contact your
                    administrator.
                </p>

                <div className="mt-3">
                    <Button onClick={() => router.push("/dashboard")}>
                        Go back to Dashboard
                    </Button>
                </div>
            </div>
        </div>
    );
}
