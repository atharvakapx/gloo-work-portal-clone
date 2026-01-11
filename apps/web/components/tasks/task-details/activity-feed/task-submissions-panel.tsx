"use client";

import { GlassCard } from "@/components/ui/glass";
import type { TaskSubmission } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@gloo-work-portal/ui/components/collapsible";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { formatDateShort } from "@gloo-work-portal/utils/date";
import {
    CheckCircle2,
    ChevronDown,
    Clock,
    ExternalLink,
    Paperclip,
    Plus,
} from "lucide-react";
import { useState } from "react";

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
    const hasLinks =
        submission.additionalLinks && submission.additionalLinks.length > 0;
    const [isLinksOpen, setIsLinksOpen] = useState(false);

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
                <div className="flex items-center gap-2">
                    {submission.isAnswered ? (
                        <Badge
                            variant="default"
                            className="bg-green-600 hover:bg-green-700"
                        >
                            <CheckCircle2 className="mr-1 size-3" />
                            Answered
                        </Badge>
                    ) : (
                        <Badge variant="secondary">Pending</Badge>
                    )}
                    <Badge variant="outline">
                        {submission.responseDeadline
                            ? `Due ${formatDateShort(submission.responseDeadline)}`
                            : "No deadline"}
                    </Badge>
                </div>
            </div>

            {submission.description && (
                <p className="text-muted-foreground mt-3 text-sm">
                    {submission.description}
                </p>
            )}

            <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-3 text-xs">
                {submission.responseDeadline && (
                    <span className="flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {formatDateShort(submission.responseDeadline)}
                    </span>
                )}
                {hasAttachment && (
                    <a
                        href={attachment?.url ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="border-border text-foreground hover:bg-muted flex items-center gap-2 rounded-full border px-3 py-1 transition-colors"
                    >
                        <Paperclip className="size-3.5" />
                        Attachment
                    </a>
                )}
            </div>

            {/* Additional Links - Separate section below */}
            {hasLinks && (
                <div className="border-border/50 mt-4 border-t pt-4">
                    <Collapsible
                        open={isLinksOpen}
                        onOpenChange={setIsLinksOpen}
                    >
                        <CollapsibleTrigger asChild>
                            <button
                                type="button"
                                className="text-primary hover:text-primary/80 flex w-full items-center justify-between font-medium transition-colors"
                            >
                                <span className="flex items-center gap-2">
                                    <ExternalLink size={16} />
                                    <span>
                                        {submission.additionalLinks?.length ??
                                            0}{" "}
                                        Additional Link
                                        {(submission.additionalLinks?.length ??
                                            0) !== 1
                                            ? "s"
                                            : ""}
                                    </span>
                                </span>
                                <ChevronDown
                                    className={`size-4 transition-transform ${
                                        isLinksOpen ? "rotate-180" : ""
                                    }`}
                                />
                            </button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-3">
                            <div className="grid grid-cols-1 gap-3">
                                {submission.additionalLinks?.map(
                                    (link, index) => (
                                        <GlassCard key={index} className="p-3">
                                            <a
                                                href={
                                                    link.link.startsWith("http")
                                                        ? link.link
                                                        : `https://${link.link}`
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-primary flex items-start gap-2 hover:underline"
                                            >
                                                <ExternalLink
                                                    size={16}
                                                    className="shrink-0"
                                                />
                                                <span className="break-words">
                                                    {link.description || "Link"}
                                                </span>
                                            </a>
                                        </GlassCard>
                                    )
                                )}
                            </div>
                        </CollapsibleContent>
                    </Collapsible>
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
