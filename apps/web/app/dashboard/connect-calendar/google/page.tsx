"use client";

import { useSearchParams } from "next/navigation";

export default function ConnectGoogleCalendarPage() {
    const searchParams = useSearchParams();
    const code = searchParams.get("code");

    if (!code) {
        return null;
    }

    console.log({ code });

    return null;
}
