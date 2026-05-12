"use client";

import { OAUTH_STATE_STORAGE_KEY } from "@/components/time-manager/connect-google-calendar";
import { useConnectGoogleCalendar } from "@/hooks/calendar/useConnectGoogleCalendar";
import { Button } from "@gloo-work-portal/ui/components/button";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function ConnectGoogleCalendarPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const code = searchParams.get("code");
    const incomingState = searchParams.get("state");
    const oauthError = searchParams.get("error");

    const { mutateAsync, isPending } = useConnectGoogleCalendar();
    const [errorMessage, setErrorMessage] = useState<string | null>(
        oauthError ? `Google returned: ${oauthError}` : null
    );
    const [connected, setConnected] = useState(false);
    const ranRef = useRef(false);

    useEffect(() => {
        if (ranRef.current) return;
        if (!code) return;
        ranRef.current = true;

        // CSRF check: the state we stored before redirecting must match the
        // one Google echoed back. If a victim is tricked into loading a
        // crafted `?code=...` URL, sessionStorage will be empty (they never
        // started the flow from this tab) and we abort.
        const expectedState = sessionStorage.getItem(OAUTH_STATE_STORAGE_KEY);
        sessionStorage.removeItem(OAUTH_STATE_STORAGE_KEY);
        if (
            !expectedState ||
            !incomingState ||
            expectedState !== incomingState
        ) {
            setErrorMessage(
                "Authorization could not be verified. Please start the connection again from Time Manager."
            );
            return;
        }

        (async () => {
            try {
                await mutateAsync({ code });
                setConnected(true);
                setTimeout(() => {
                    router.replace("/dashboard/time-manager");
                }, 800);
            } catch (error) {
                const message =
                    error instanceof Error
                        ? error.message
                        : "Failed to connect Google Calendar";
                setErrorMessage(message);
            }
        })();
    }, [code, incomingState, mutateAsync, router]);

    if (errorMessage) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
                <h1 className="text-foreground text-xl font-semibold">
                    Couldn&apos;t connect Google Calendar
                </h1>
                <p className="text-muted-foreground text-sm">{errorMessage}</p>
                <Button
                    onClick={() => router.replace("/dashboard/time-manager")}
                >
                    Try again
                </Button>
            </div>
        );
    }

    if (connected) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 p-8 text-center">
                <h1 className="text-foreground text-xl font-semibold">
                    Connected!
                </h1>
                <p className="text-muted-foreground text-sm">
                    Redirecting to your time manager…
                </p>
            </div>
        );
    }

    if (isPending || code) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 p-8 text-center">
                <h1 className="text-foreground text-xl font-semibold">
                    Connecting Google Calendar…
                </h1>
                <p className="text-muted-foreground text-sm">
                    This should only take a moment.
                </p>
            </div>
        );
    }

    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
            <h1 className="text-foreground text-xl font-semibold">
                No authorization code provided
            </h1>
            <Button onClick={() => router.replace("/dashboard/time-manager")}>
                Back to Time Manager
            </Button>
        </div>
    );
}
