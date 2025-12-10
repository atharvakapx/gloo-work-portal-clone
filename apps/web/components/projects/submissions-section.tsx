"use client";

import { GlassCard } from "@/components/ui/glass";
import { useProjectSubmissions } from "@/hooks/projects/useProjectSubmissions";
import type { Project } from "@gloo-work-portal/api-types";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@gloo-work-portal/ui/components/collapsible";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { formatDate } from "@gloo-work-portal/utils/date";
import {
    Calendar,
    ChevronDown,
    Download,
    ExternalLink,
    FileText,
    Reply,
    Send,
    Upload,
} from "lucide-react";
import { useState } from "react";
import { AddSubmission } from "./add-submission";

export function SubmissionsSection({ project }: { project: Project }) {
    const {
        data: submissions,
        isLoading,
        isError,
    } = useProjectSubmissions({
        projectId: project.id,
    });

    if (isLoading) {
        return (
            <div className="flex h-full w-full items-center justify-center">
                <Spinner />
            </div>
        );
    }

    if (isError) {
        return <PageError />;
    }

    return (
        <div className="bg-card border-border space-y-8 rounded-xl border p-6 shadow-sm">
            {/* title | action buttons */}
            <div className="flex items-center justify-between gap-5">
                <div className="flex flex-col">
                    <h2 className="text-foreground mb-2 flex items-center gap-2 text-2xl font-bold">
                        <Upload size={24} className="text-primary" />
                        Project Submissions
                    </h2>

                    <p className="text-muted-foreground text-sm">
                        View all submissions and track responses for this
                        project
                    </p>
                </div>

                {/* --- Add Submission --- */}
                <AddSubmission project={project} />
            </div>

            <div className="space-y-6">
                {submissions && submissions.submissions.length > 0 ? (
                    submissions.submissions.map((submission) => (
                        <SubmissionCard
                            key={submission.id}
                            submission={submission}
                        />
                    ))
                ) : (
                    <div className="bg-muted border-border text-muted-foreground rounded-xl border p-6 text-center">
                        No submissions found for this project.
                    </div>
                )}
            </div>
        </div>
    );
}

function SubmissionCard({
    submission,
}: {
    submission: import("@gloo-work-portal/api-types").ProjectSubmission;
}) {
    const hasLinks =
        submission.additionalLinks && submission.additionalLinks.length > 0;
    const [isLinksOpen, setIsLinksOpen] = useState(false);

    return (
        <div className="bg-card border-border rounded-xl border p-6 shadow-sm">
            <div className="mb-4">
                {submission.description && (
                    <p className="text-foreground mb-2 text-base">
                        <span className="flex items-center gap-2 font-semibold">
                            <FileText size={18} className="text-secondary" />{" "}
                            Description:
                        </span>
                        {submission.description}
                    </p>
                )}
                <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
                    <DetailItem
                        icon={
                            <Send
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                        }
                        label="Submitted By"
                        value={submission.submittedBy.name}
                    />
                    <DetailItem
                        icon={
                            <Reply
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                        }
                        label="Response By"
                        value={submission.responseBy.name}
                    />
                    <DetailItem
                        icon={
                            <Calendar
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                        }
                        label="Response Deadline"
                        value={formatDate(submission.responseDeadline ?? "")}
                    />
                </div>
            </div>

            {/* Attachment Section */}
            {submission.attachment && submission.attachment.url ? (
                <div className="border-border mt-4 border-t pt-4">
                    <a
                        href={submission.attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary inline-flex items-center font-medium hover:underline"
                    >
                        <Download size={16} className="mr-2" />
                        Download Attachment
                    </a>
                </div>
            ) : (
                <div className="border-border mt-4 border-t pt-4">
                    <p className="text-muted-foreground text-sm italic">
                        No attachment provided for this submission.
                    </p>
                </div>
            )}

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
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {submission.additionalLinks?.map(
                                    (link, index) => (
                                        <GlassCard key={index} className="p-4">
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
        </div>
    );
}

function DetailItem({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string | null;
}) {
    return (
        <div className="flex items-center gap-2">
            {icon}

            <span className="text-muted-foreground">
                {label}:{" "}
                <span className="text-foreground break-words font-medium">
                    {value ?? "N/A"}
                </span>
            </span>
        </div>
    );
}
