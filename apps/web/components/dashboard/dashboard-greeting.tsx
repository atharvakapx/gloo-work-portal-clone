"use client";

import { useState, useEffect } from "react";
import { useUserTimeEntries } from "@/hooks/users/useUserTimeEntries";
import { usePendingResponseRequests } from "@/hooks/task-submissions/usePendingResponseRequests";
import { TIME_ENTRY_TYPES } from "@gloo-work-portal/constants/db";
import { formatDateOnly } from "@gloo-work-portal/utils/date";

type DashboardGreetingProps = {
    userId: string;
    userName: string;
    showSummary?: boolean;
};

function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 17) return "Good afternoon";
    return "Good evening";
}

function formatCurrentDate(): string {
    return new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

export function DashboardGreeting({
    userId,
    userName,
    showSummary = true,
}: DashboardGreetingProps) {
    const [greeting, setGreeting] = useState("");
    const [currentDate, setCurrentDate] = useState("");

    const { data: timeEntriesData } = useUserTimeEntries({ userId });
    const { data: responseRequests } = usePendingResponseRequests({ userId });

    useEffect(() => {
        setGreeting(getGreeting());
        setCurrentDate(formatCurrentDate());
    }, []);

    const today = formatDateOnly(new Date());
    const todayTaskCount =
        timeEntriesData?.entries?.filter((entry) => {
            const entryDate = entry.date?.split("T")[0];
            return (
                entryDate === today &&
                (entry.type === TIME_ENTRY_TYPES.BILLED_TASK ||
                    entry.type === TIME_ENTRY_TYPES.UNBILLED_TASK ||
                    entry.type === TIME_ENTRY_TYPES.TIME_BLOCK)
            );
        }).length ?? 0;

    const pendingCount = responseRequests?.length ?? 0;

    const parts: string[] = [];
    if (todayTaskCount > 0)
        parts.push(
            `${todayTaskCount} task${todayTaskCount !== 1 ? "s" : ""} today`
        );
    if (pendingCount > 0)
        parts.push(
            `${pendingCount} pending response${pendingCount !== 1 ? "s" : ""}`
        );

    const oneLiner =
        parts.length > 0
            ? `You have ${parts.join(" and ")}`
            : "You're all caught up!";

    return (
        <div className="flex flex-col gap-1">
            <h1 className="text-balance text-3xl font-bold">
                {greeting ? `${greeting}, ${userName}` : `Hi, ${userName}`}
            </h1>
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <span>{currentDate}</span>
                {showSummary && (
                    <>
                        <span>·</span>
                        <span>{oneLiner}</span>
                    </>
                )}
            </div>
        </div>
    );
}
