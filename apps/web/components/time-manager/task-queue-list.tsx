"use client";

import { useUserTasksForTimeManager } from "@/hooks/users/useUserTasksForTimeManager";
import { useSession } from "@/lib/auth";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import DOMPurify from "dompurify";
import { AlertCircle, Calendar, Clock } from "lucide-react";
import Link from "next/link";

export function TaskQueueList() {
    const { data: session } = useSession();
    const userId = session?.user?.id;
    const { data, isLoading, isError } = useUserTasksForTimeManager({
        userId: userId || "",
    });

    if (!userId) return null;

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    const unscheduledTasks = data?.unscheduled ?? [];

    if (unscheduledTasks.length === 0) {
        return (
            <div className="bg-card border-border rounded-lg border p-6">
                <div className="flex flex-col items-center justify-center gap-2 text-center">
                    <Calendar className="text-muted-foreground size-8" />
                    <p className="text-muted-foreground text-sm">
                        No unscheduled tasks
                    </p>
                    <p className="text-muted-foreground text-xs">
                        All tasks have been scheduled
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-card border-border rounded-lg border">
            <div className="border-border flex items-center justify-between border-b p-4">
                <h3 className="font-semibold">Task Queue</h3>
                <Badge variant="secondary">{unscheduledTasks.length}</Badge>
            </div>
            <div className="max-h-[600px] overflow-y-auto p-4">
                <div className="flex flex-col gap-3">
                    {unscheduledTasks.map((task) => (
                        <div
                            key={task.id}
                            className={cn(
                                "bg-background border-border hover:bg-accent flex flex-col gap-2 rounded-lg border p-4 transition-colors",
                                task.isUrgent &&
                                    "border-l-destructive border-l-4"
                            )}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <Link
                                    href={`/dashboard/projects/${task.projectId}/tasks/${task.id}`}
                                    className="text-foreground text-sm font-medium hover:underline"
                                >
                                    {task.title}
                                </Link>
                                {task.isUrgent && (
                                    <AlertCircle className="text-destructive size-4 shrink-0" />
                                )}
                            </div>
                            {task.description && (
                                <div
                                    className="text-muted-foreground prose prose-sm max-h-[3rem] max-w-none overflow-hidden text-xs [&_p]:m-0 [&_p]:line-clamp-2"
                                    dangerouslySetInnerHTML={{
                                        __html: DOMPurify.sanitize(
                                            task.description
                                        ),
                                    }}
                                />
                            )}
                            <div className="text-muted-foreground flex items-center gap-4 text-xs">
                                {task.dueDate && (
                                    <div className="flex items-center gap-1">
                                        <Calendar className="size-3" />
                                        <span>
                                            Due: {formatDate(task.dueDate)}
                                        </span>
                                    </div>
                                )}
                                {task.totalTimeMinutes && (
                                    <div className="flex items-center gap-1">
                                        <Clock className="size-3" />
                                        <span>
                                            {Math.round(
                                                task.totalTimeMinutes / 60
                                            )}{" "}
                                            hrs
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
