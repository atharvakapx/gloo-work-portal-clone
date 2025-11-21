"use client";

import { useProject } from "@/hooks/projects/useProject";
import { useProjectSubmissions } from "@/hooks/projects/useProjectSubmissions";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { formatDate } from "@gloo-work-portal/utils/date";
import {
    Building2,
    Calendar,
    CalendarDays,
    CheckCircle,
    CheckSquare,
    Clock,
    Download,
    FileText,
    ListTodo,
    PlayCircle,
    Reply,
    Send,
    User,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type React from "react";
import { AddSubmission } from "./add-submission";

export function ProjectDetails() {
    const params = useParams();
    const projectId = params.projectId as string;
    const { data: project, isLoading, isError } = useProject(projectId);

    const {
        data: submissions,
        isLoading: submissionsLoading,
        isError: submissionsError,
    } = useProjectSubmissions({
        projectId,
    });

    if (isLoading || submissionsLoading) {
        return <PageLoading />;
    }

    if (isError || submissionsError) {
        return <PageError />;
    }

    if (!project) {
        return null;
    }

    // Function to determine status badge styling based on ProjectStatusValue
    const getStatusClasses = (status: ProjectStatusValue) => {
        switch (status) {
            case "active":
                return "bg-primary/20 text-primary border border-primary/40";
            case "completed":
                return "bg-accent/20 text-accent-foreground border border-accent/40";
            default:
                return "bg-muted/20 text-muted-foreground border border-muted/40";
        }
    };

    const getStatusIcon = (status: ProjectStatusValue) => {
        switch (status) {
            case "active":
                return <PlayCircle size={14} />;
            case "completed":
                return <CheckCircle size={14} />;
            default:
                return <></>; // Should not happen with strict typing
        }
    };

    return (
        <div className="mx-auto w-full max-w-6xl space-y-10 px-8 py-10">
            {/* --- Project Details Section --- */}
            <div className="bg-card border-border overflow-hidden rounded-xl border shadow-md">
                {/* Project Header (Variant 2 style) */}
                <div className="bg-muted flex items-center justify-between p-6">
                    <h1 className="text-foreground mr-4 truncate text-2xl font-bold">
                        {project.title}
                    </h1>
                    <div
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium uppercase ${getStatusClasses(
                            project.status
                        )}`}
                    >
                        {getStatusIcon(project.status)}
                        <span>{project.status}</span>
                    </div>
                </div>

                <div className="p-6">
                    {project.description && (
                        <p className="text-muted-foreground mb-6 text-sm">
                            {project.description}
                        </p>
                    )}

                    {/* Project Core Details Grid */}
                    <div className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                        <DetailItem
                            icon={
                                <Building2
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                            }
                            label="Client"
                            value={project.client.name}
                        />
                        <DetailItem
                            icon={
                                <User
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                            }
                            label="Created By"
                            value={project.createdBy.name}
                        />
                        <DetailItem
                            icon={
                                <CalendarDays
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                            }
                            label="Start Date"
                            value={formatDate(project.startDate)}
                        />
                        {project.endDate && (
                            <DetailItem
                                icon={
                                    <CalendarDays
                                        size={16}
                                        className="text-muted-foreground flex-shrink-0"
                                    />
                                }
                                label="End Date"
                                value={formatDate(project.endDate)}
                            />
                        )}
                    </div>

                    {/* Team Members Section */}
                    {project.team && project.team.length > 0 && (
                        <div className="border-border mt-8 border-t pt-6">
                            <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-semibold">
                                <Users size={20} className="text-primary" />{" "}
                                Project Team ({project.team.length})
                            </h3>
                            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                                {project.team.map((member) => (
                                    <div
                                        key={member.user.id}
                                        className="text-muted-foreground flex items-center gap-2 text-sm"
                                    >
                                        <User
                                            size={16}
                                            className="flex-shrink-0"
                                        />
                                        <span className="text-foreground truncate font-medium">
                                            {member.user.name}
                                        </span>
                                        <span className="ml-auto flex items-center gap-1 text-xs">
                                            <Clock
                                                size={12}
                                                className="text-muted-foreground"
                                            />
                                            {member.noOfHours} hrs
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* --- Tasks Section --- */}
            <div className="bg-card border-border rounded-xl border p-6 shadow-sm">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-foreground mb-2 flex items-center gap-2 text-2xl font-bold">
                            <CheckSquare size={24} className="text-primary" />
                            Tasks
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            Manage and track all tasks for this project
                        </p>
                    </div>
                    <Link href={`/dashboard/projects/${projectId}/tasks`}>
                        <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                            <ListTodo className="mr-2 h-4 w-4" />
                            View All Tasks
                        </Button>
                    </Link>
                </div>
            </div>

            {/* --- Add Submission Component (if needed, this would integrate here) --- */}
            {/* Assuming `AddSubmission` is a form or button to create new submissions */}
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
