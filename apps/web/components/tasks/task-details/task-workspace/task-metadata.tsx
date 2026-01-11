"use client";

import type { Task } from "@gloo-work-portal/api-types";
import { formatDateShort } from "@gloo-work-portal/utils/date";
import { Calendar, Users } from "lucide-react";

type TaskMetadataProps = {
    task: Task;
};

export function TaskMetadata({ task }: TaskMetadataProps) {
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
        </div>
    );
}
