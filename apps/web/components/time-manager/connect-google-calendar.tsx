import { WEB_ENV } from "@gloo-work-portal/env/web";
import { Button } from "@gloo-work-portal/ui/components/button";

export function ConnectGoogleCalendar() {
    function handleConnectGoogle() {
        const params = new URLSearchParams({
            client_id: WEB_ENV.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
            redirect_uri: `${WEB_ENV.NEXT_PUBLIC_BASE_URL}/dashboard/connect-calendar/google`,
            response_type: "code",
            scope: "https://www.googleapis.com/auth/calendar.readonly",
            access_type: "offline", // important to get refresh token
            prompt: "consent", // ensures refresh token even if already authorized
        });

        const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

        window.open(url, "_blank");
    }

    return (
        <Button onClick={handleConnectGoogle} variant="default" size="lg">
            Connect Google Calendar
        </Button>
    );
}
