"use client";

import type { Task } from "@gloo-work-portal/api-types";
import { formatDateShort } from "@gloo-work-portal/utils/date";
import { Calendar, Clock, Users } from "lucide-react";

type TaskMetadataProps = {
    task: Task;
};

/**
 * Format time from HH:MM:SS or HH:MM to 12-hour format
 */
function formatTime(time: string | null): string {
    if (!time) return "";
    const [hourStr, minuteStr] = time.split(":");
    const hour = parseInt(hourStr, 10);
    const minute = minuteStr;
    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    const ampm = hour < 12 ? "AM" : "PM";
    return `${hour12}:${minute} ${ampm}`;
}

export function TaskMetadata({ task }: TaskMetadataProps) {
    const hasScheduledTime = task.startTime && task.endTime;

    return (
        <div className="border-border bg-muted/40 space-y-6 rounded-xl border p-5 shadow-sm">
            {/* ---------------------------------------------------- */}
            {/* ASSIGNEES */}
            {/* ---------------------------------------------------- */}
            <div className="space-y-1">
                <div className="text-foreground flex items-center gap-2 text-sm font-medium">
                    <Users size={16} className="text-muted-foreground" />
                    Assignees
                </div>

                <div className="flex flex-wrap items-center gap-2 pl-6">
                    {task.assignees?.length ? (
                        task.assignees.map((a) => (
                            <span
                                key={a.id}
                                className="bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-foreground rounded-full px-3 py-1 text-xs font-medium"
                            >
                                {a.name}
                            </span>
                        ))
                    ) : (
                        <span className="text-muted-foreground text-sm">
                            No assignees
                        </span>
                    )}
                </div>
            </div>

            {/* ---------------------------------------------------- */}
            {/* DATES GRID */}
            {/* ---------------------------------------------------- */}
            <div className="grid grid-cols-2 gap-4">
                {/* Start */}
                <div className="flex flex-col gap-1">
                    <div className="text-foreground flex items-center gap-2 text-sm font-medium">
                        <Calendar size={16} className="text-muted-foreground" />
                        Start Date
                    </div>
                    <span className="pl-6 text-sm">
                        {formatDateShort(task.startDate)}
                    </span>
                </div>

                {/* Due */}
                <div className="flex flex-col gap-1">
                    <div className="text-foreground flex items-center gap-2 text-sm font-medium">
                        <Calendar size={16} className="text-muted-foreground" />
                        Due Date
                    </div>
                    <span className="pl-6 text-sm">
                        {task.dueDate
                            ? formatDateShort(task.dueDate)
                            : "Not set"}
                    </span>
                </div>
            </div>

            {/* ---------------------------------------------------- */}
            {/* SCHEDULED TIME */}
            {/* ---------------------------------------------------- */}
            {hasScheduledTime && (
                <div className="flex flex-col gap-1">
                    <div className="text-foreground flex items-center gap-2 text-sm font-medium">
                        <Clock size={16} className="text-muted-foreground" />
                        Scheduled Time
                    </div>
                    <span className="pl-6 text-sm">
                        {formatTime(task.startTime)} -{" "}
                        {formatTime(task.endTime)}
                    </span>
                </div>
            )}
        </div>
    );
}
