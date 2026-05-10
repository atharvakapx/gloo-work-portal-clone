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

function startGoogleOAuthFlow() {
    const redirectUri = `${window.location.origin}/dashboard/connect-calendar/google`;

    const params = new URLSearchParams({
        client_id: WEB_ENV.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: GOOGLE_OAUTH_SCOPE,
        access_type: "offline", // important to get refresh token
        prompt: "consent", // ensures refresh token even if already authorized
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
