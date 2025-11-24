"use client";

import { GlassCard } from "@/components/ui/glass";
import type { TaskSubmission } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { formatDateShort } from "@gloo-work-portal/utils/date";
import { BookOpenCheck, Clock, Paperclip, Plus } from "lucide-react";

const SCROLL_AREA =
    "max-h-60 overflow-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

type TaskSubmissionsPanelProps = {
    submissions: TaskSubmission[];
    isLoading: boolean;
    onAddSubmission: () => void;
};

export function TaskSubmissionsPanel({
    submissions,
    isLoading,
    onAddSubmission,
}: TaskSubmissionsPanelProps) {
    return (
        <GlassCard className="space-y-5" variant="elevated">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-foreground text-lg font-semibold">
                    Submissions
                </h3>
                <Button variant={"outline"} onClick={onAddSubmission}>
                    <Plus className="mr-2 size-4" />
                    Add Submission
                </Button>
            </div>

            <div className={`space-y-4 ${SCROLL_AREA}`}>
                {isLoading ? (
                    <SubmissionsSkeleton />
                ) : submissions.length ? (
                    submissions.map((submission) => (
                        <SubmissionCard
                            key={submission.id}
                            submission={submission}
                        />
                    ))
                ) : (
                    <EmptySubmissionState />
                )}
            </div>
        </GlassCard>
    );
}

function SubmissionsSkeleton() {
    return (
        <>
            {Array.from({ length: 2 }).map((_, index) => (
                <div
                    key={`submission-skeleton-${index}`}
                    className="border-border/50 space-y-2 rounded-2xl border p-4"
                >
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                </div>
            ))}
        </>
    );
}

function SubmissionCard({ submission }: { submission: TaskSubmission }) {
    const attachment = submission.attachment;
    const hasAttachment = Boolean(attachment?.key);

    return (
        <article className="border-border/60 bg-card/70 rounded-2xl border p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-foreground text-sm font-semibold">
                        Requested by {submission.submittedBy.name}
                    </p>
                    <p className="text-muted-foreground text-xs">
                        Assigned to{" "}
                        {submission.responseBy?.name ?? "Unassigned"}
                    </p>
                </div>
                <Badge variant="outline">
                    {submission.responseDeadline
                        ? `Due ${formatDateShort(submission.responseDeadline)}`
                        : "No deadline"}
                </Badge>
            </div>

            {submission.description && (
                <p className="text-muted-foreground mt-3 text-sm">
                    {submission.description}
                </p>
            )}

            <div className="text-muted-foreground mt-3 flex flex-wrap gap-3 text-xs">
                {submission.responseDeadline && (
                    <span className="flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {formatDateShort(submission.responseDeadline)}
                    </span>
                )}
                <span className="flex items-center gap-1">
                    <BookOpenCheck className="size-3.5" />
                    Will appear in assignee dashboards
                </span>
            </div>

            {hasAttachment && (
                <div className="mt-3 flex flex-wrap gap-2">
                    <a
                        href={attachment?.url ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="border-border text-foreground hover:bg-muted flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
                    >
                        <Paperclip className="size-3.5" />
                        {attachment?.key?.split("/").pop() ?? "Attachment"}
                    </a>
                </div>
            )}
        </article>
    );
}

function EmptySubmissionState() {
    return (
        <div className="border-border text-muted-foreground rounded-2xl border border-dashed p-6 text-center text-sm">
            No response requests yet. Use “Request Response” to send someone a
            time-stamped action item with optional files.
        </div>
    );
}
