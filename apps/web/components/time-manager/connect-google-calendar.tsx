"use client";

import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { WEB_ENV } from "@gloo-work-portal/env/web";
import { Button } from "@gloo-work-portal/ui/components/button";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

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

    function handleConnectGoogle() {
        const redirectUri = `${window.location.origin}/dashboard/connect-calendar/google`;

        const params = new URLSearchParams({
            client_id: WEB_ENV.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
            redirect_uri: redirectUri,
            response_type: "code",
            scope: "https://www.googleapis.com/auth/calendar.readonly",
            access_type: "offline", // important to get refresh token
            prompt: "consent", // ensures refresh token even if already authorized
        });

        const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

        window.open(url, "_blank");
    }

    // Only show button if tokens are missing
    if (user?.hasGoogleCalendar) {
        return null;
    }

    return (
        <Button onClick={handleConnectGoogle} variant="default" size="lg">
            Connect Google Calendar
        </Button>
    );
}
