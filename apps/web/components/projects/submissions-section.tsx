import { useProjectSubmissions } from "@/hooks/projects/useProjectSubmissions";
import type { Project } from "@gloo-work-portal/api-types";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { formatDate } from "@gloo-work-portal/utils/date";
import { Calendar, Download, FileText, Reply, Send } from "lucide-react";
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
        <div className="bg-card border-border space-y-6 rounded-xl border p-6 shadow-sm">
            {/* --- Add Submission --- */}
            <AddSubmission project={project} />

            {/* --- Submissions Section --- */}
            <div>
                <h2 className="text-foreground mb-6 text-3xl font-bold">
                    Submissions
                </h2>
                <div className="space-y-6">
                    {submissions && submissions.submissions.length > 0 ? (
                        submissions.submissions.map((submission) => (
                            <div
                                key={submission.id}
                                className="bg-card border-border rounded-xl border p-6 shadow-sm"
                            >
                                <div className="mb-4">
                                    {submission.description && (
                                        <p className="text-foreground mb-2 text-base">
                                            <span className="flex items-center gap-2 font-semibold">
                                                <FileText
                                                    size={18}
                                                    className="text-secondary"
                                                />{" "}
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
                                            value={formatDate(
                                                submission.responseDeadline ??
                                                    ""
                                            )}
                                        />
                                    </div>
                                </div>
                                {submission.attachment &&
                                submission.attachment.url ? (
                                    <div className="border-border mt-4 border-t pt-4">
                                        <a
                                            href={submission.attachment.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary inline-flex items-center font-medium hover:underline"
                                        >
                                            <Download
                                                size={16}
                                                className="mr-2"
                                            />{" "}
                                            Download Attachment
                                        </a>
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground border-border mt-4 border-t pt-4 text-sm italic">
                                        No attachment provided for this
                                        submission.
                                    </p>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="bg-muted border-border text-muted-foreground rounded-xl border p-6 text-center">
                            No submissions found for this project.
                        </div>
                    )}
                </div>
            </div>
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
