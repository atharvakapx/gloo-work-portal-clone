"use client";

import { ConnectGoogleCalendar } from "@/components/time-manager/connect-google-calendar";
import { TimeManagerCalendar } from "@/components/time-manager/time-manager-calendar";
import { useSession } from "@/lib/auth";

export default function TimeManagerPage() {
    const { data: session } = useSession();

    if (!session?.user) {
        return null;
    }

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Time Manager</h1>

                <ConnectGoogleCalendar />
            </div>

            <TimeManagerCalendar userId={session?.user.id} />
        </>
    );
}
