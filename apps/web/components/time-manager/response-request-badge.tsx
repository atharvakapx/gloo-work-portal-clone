"use client";

import { useMarkProjectSubmissionAsAnswered } from "@/hooks/projects/useMarkProjectSubmissionAsAnswered";
import { useMarkSubmissionAsRead } from "@/hooks/task-submissions/useMarkSubmissionAsRead";
import { useMarkTaskSubmissionAsAnswered } from "@/hooks/task-submissions/useMarkTaskSubmissionAsAnswered";
import { usePendingResponseRequests } from "@/hooks/task-submissions/usePendingResponseRequests";
import { useSession } from "@/lib/auth";
import type { PendingResponseRequest } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { Separator } from "@gloo-work-portal/ui/components/separator";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle2, ExternalLink, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function ResponseRequestBadge() {
    const { data: session } = useSession();
    const userId = session?.user?.id;
    const [isOpen, setIsOpen] = useState(false);
    const { data: requests = [], isLoading } = usePendingResponseRequests({
        userId: userId || "",
    });
    const { mutateAsync: markAsRead } = useMarkSubmissionAsRead();
    const { mutateAsync: markTaskAsAnswered } =
        useMarkTaskSubmissionAsAnswered();
    const { mutateAsync: markProjectAsAnswered } =
        useMarkProjectSubmissionAsAnswered();

    const count = requests.length;

    function getRequestLink(request: PendingResponseRequest) {
        if (request.source === "task") {
            return `/dashboard/projects/${request.task.projectId}/tasks/${request.taskId}`;
        }
        return `/dashboard/projects/${request.project.id}`;
    }

    function getRequestTitle(request: PendingResponseRequest) {
        if (request.source === "task") {
            return request.task.title;
        }
        return request.project.title;
    }

    async function handleOpenRequest(request: PendingResponseRequest) {
        if (!userId) return;

        // Mark as read silently (no toast needed for navigation)
        if (!request.isRead) {
            markAsRead({ userId, submissionId: request.id }).catch(() => {
                // Silent - navigation is the primary action
            });
        }

        setIsOpen(false);
    }

    async function handleMarkDone(
        e: React.MouseEvent,
        request: PendingResponseRequest
    ) {
        e.preventDefault();
        e.stopPropagation();
        if (!userId) return;

        const toast = new ToastNotification("mark-submission-done");

        try {
            toast.loading("Marking as done...");
            if (request.source === "task") {
                await markTaskAsAnswered({
                    taskId: request.taskId,
                    submissionId: request.id,
                });
            } else {
                await markProjectAsAnswered({
                    projectId: request.project.id,
                    submissionId: request.id,
                });
            }
            toast.success("Response request completed!");
        } catch (error) {
            toast.error("Failed to mark as done", {
                description: getErrorMessage(error),
            });
        }
    }

    if (!userId) return null;

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <MessageSquare className="size-5" />
                    {count > 0 && (
                        <span className="bg-primary text-primary-foreground absolute right-1 top-1 flex size-5 items-center justify-center rounded-full text-[10px] font-bold">
                            {count > 9 ? "9+" : count}
                        </span>
                    )}
                    <span className="sr-only">Response Requests</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="end">
                <div className="flex items-center justify-between p-4">
                    <h3 className="font-semibold">Response Requests</h3>
                    {count > 0 && (
                        <Badge variant="secondary">{count} pending</Badge>
                    )}
                </div>

                <Separator />

                {isLoading ? (
                    <div className="flex h-[200px] items-center justify-center">
                        <PageLoading />
                    </div>
                ) : requests.length === 0 ? (
                    <div className="flex h-[200px] items-center justify-center">
                        <p className="text-muted-foreground text-sm">
                            No pending response requests
                        </p>
                    </div>
                ) : (
                    <div className="max-h-[400px] overflow-y-auto">
                        {requests.map((request) => (
                            <div
                                key={request.id}
                                className="hover:bg-accent border-border border-b p-3 transition-colors last:border-b-0"
                            >
                                <Link
                                    href={getRequestLink(request)}
                                    target="_blank"
                                    onClick={() => handleOpenRequest(request)}
                                    className="flex min-w-0 flex-1 flex-col gap-1"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <h4 className="text-sm font-medium">
                                            {getRequestTitle(request)}
                                        </h4>
                                        <ExternalLink
                                            size={14}
                                            className="text-muted-foreground mt-0.5 shrink-0"
                                        />
                                    </div>
                                    {request.description && (
                                        <p className="text-muted-foreground line-clamp-2 text-xs">
                                            {request.description}
                                        </p>
                                    )}
                                    <div className="text-muted-foreground flex items-center gap-2 text-xs">
                                        <span>
                                            From: {request.submittedBy.name}
                                        </span>
                                        {request.responseDeadline && (
                                            <>
                                                <span>&middot;</span>
                                                <span>
                                                    Due:{" "}
                                                    {formatDistanceToNow(
                                                        new Date(
                                                            request.responseDeadline
                                                        ),
                                                        { addSuffix: true }
                                                    )}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </Link>
                                <div className="mt-2 flex justify-end">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="text-muted-foreground h-7 gap-1.5 text-xs hover:border-green-500 hover:text-green-600"
                                        onClick={(e) =>
                                            handleMarkDone(e, request)
                                        }
                                    >
                                        <CheckCircle2 size={14} />
                                        Mark Done
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}
