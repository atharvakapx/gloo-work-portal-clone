"use client";

import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { WEB_ENV } from "@gloo-work-portal/env/web";
import { Button } from "@gloo-work-portal/ui/components/button";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";
import { GoogleCalendarSettings } from "./google-calendar-settings";

const GOOGLE_OAUTH_SCOPE = [
    "https://www.googleapis.com/auth/calendar.events.owned",
    "https://www.googleapis.com/auth/calendar.freebusy",
    "openid",
    "email",
].join(" ");

// Key under which we stash the per-flow CSRF state. Read by the callback
// page to confirm the redirect was started from this browser session.
export const OAUTH_STATE_STORAGE_KEY = "google-calendar-oauth-state";

function generateOAuthState(): string {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function startGoogleOAuthFlow() {
    const redirectUri = `${window.location.origin}/dashboard/connect-calendar/google`;
    // CSRF defence: bind the OAuth round-trip to this browser session. Without
    // a state param, an attacker can pre-build a `?code=...` URL and trick a
    // logged-in victim into linking the attacker's Google account.
    const state = generateOAuthState();
    sessionStorage.setItem(OAUTH_STATE_STORAGE_KEY, state);

    const params = new URLSearchParams({
        client_id: WEB_ENV.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: GOOGLE_OAUTH_SCOPE,
        access_type: "offline", // important to get refresh token
        prompt: "consent", // ensures refresh token even if already authorized
        state,
    });

    const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

    window.location.assign(url);
}

function ConnectButton() {
    return (
        <Button onClick={startGoogleOAuthFlow} variant="default" size="lg">
            Connect Google Calendar
        </Button>
    );
}

function ReconnectBanner() {
    return (
        <button
            type="button"
            onClick={startGoogleOAuthFlow}
            className="inline-flex items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-800 transition-colors hover:bg-amber-500/15 dark:text-amber-200"
        >
            <AlertTriangle className="size-4" />
            Reconnect Google Calendar for two-way sync
        </button>
    );
}

export function ConnectGoogleCalendar() {
    const { data: session } = useSession();
    const userId = session?.user?.id;
    const { data: user } = useUser(userId || "", !!userId);
    const queryClient = useQueryClient();

    // Refetch user data periodically to check for token status changes
    useEffect(() => {
        if (!userId) return;

        const interval = setInterval(() => {
            queryClient.invalidateQueries({
                queryKey: ["users", { userId }],
            });
        }, 30000); // Refetch every 30 seconds

        return () => clearInterval(interval);
    }, [userId, queryClient]);

    if (!user?.hasGoogleCalendar) {
        return <ConnectButton />;
    }

    if (user.googleScopeNeedsUpgrade) {
        return <ReconnectBanner />;
    }

    return <GoogleCalendarSettings />;
}
