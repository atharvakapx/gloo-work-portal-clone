"use client";

import { useConnectGoogleCalendar } from "@/hooks/calendar/useConnectGoogleCalendar";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

export default function ConnectGoogleCalendarPage() {
    const searchParams = useSearchParams();
    const code = searchParams.get("code");

    const { mutateAsync, isPending } = useConnectGoogleCalendar();

    useEffect(() => {
        if (code) {
            mutateAsync({ code });
        }
    }, [code, mutateAsync]);

    if (isPending) {
        return <div>Connecting...</div>;
    }

    if (!code) {
        return null;
    }

    return null;
}
