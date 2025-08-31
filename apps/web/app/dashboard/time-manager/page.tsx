"use client";

import { TimeManagerCalendar } from "@/components/time-manager/time-manager-calendar";

export default function TimeManagerPage() {
    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Time Manager</h1>
            </div>

            <TimeManagerCalendar />
        </>
    );
}
