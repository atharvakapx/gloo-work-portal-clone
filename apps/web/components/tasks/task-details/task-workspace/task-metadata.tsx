"use client";

import { formatMinutesToLabel } from "@/lib/date-time";
import type { Task } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDateShort } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { AlertTriangle, Calendar, Clock, Users } from "lucide-react";
import { getTaskStatusClass } from "../../status-styles";

type TaskMetadataProps = {
    task: Task;
};

export function TaskMetadata({ task }: TaskMetadataProps) {
    return (
        <div className="border-border bg-muted/40 space-y-6 rounded-xl border p-5 shadow-sm">
            {/* ---------------------------------------------------- */}
            {/* STATUS + URGENT */}
            {/* ---------------------------------------------------- */}
            <div className="flex items-center gap-3">
                {/* Status Capsule */}
                <span
                    className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium",
                        getTaskStatusClass(task.status)
                    )}
                >
                    {Capitalize(task.status)}
                </span>

                {/* Improved URGENT Badge */}
                {task.isUrgent && (
                    <span className="bg-destructive/20 text-destructive border-destructive/30 dark:bg-destructive/10 dark:text-destructive-foreground dark:border-destructive flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold">
                        <AlertTriangle size={14} />
                        URGENT
                    </span>
                )}
            </div>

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
            {/* TIME ESTIMATE */}
            {/* ---------------------------------------------------- */}
            <div className="space-y-1">
                <div className="text-foreground flex items-center gap-2 text-sm font-medium">
                    <Clock size={16} className="text-muted-foreground" />
                    Estimated Time
                </div>
                <span className="text-muted-foreground pl-6 text-sm">
                    {formatMinutesToLabel(task.totalTimeMinutes) || "Not set"}
                </span>
            </div>
        </div>
    );
}
