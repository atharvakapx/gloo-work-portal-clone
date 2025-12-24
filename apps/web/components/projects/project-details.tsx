"use client";

import { useProject } from "@/hooks/projects/useProject";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import type { ProjectAccess } from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { GlassCard } from "@/components/ui/glass";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import {
    Building2,
    CalendarDays,
    CheckCircle,
    Clock,
    DollarSign,
    Pencil,
    PlayCircle,
    User,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import type React from "react";
import { useMemo, useState } from "react";
import { FaArrowLeftLong } from "react-icons/fa6";
import { CreateTimeEntryFromProject } from "./create-time-entry-from-project";
import { ProjectAccess as ProjectAccessModal } from "./project-access";
import { SubmissionsSection } from "./submissions-section";
import { TasksSection } from "./tasks-section";
import { UpdateProject } from "./update-project";

export function ProjectDetails() {
    const params = useParams();
    const searchParams = useSearchParams();
    const redirectView = searchParams.get("redirectView") ?? "grid";
    const status = searchParams.get("status");

    const projectId = params.projectId as string;
    const { data: project, isLoading, isError } = useProject(projectId);
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const [isUpdateProjectOpen, setIsUpdateProjectOpen] = useState(false);
    const [isProjectAccessOpen, setIsProjectAccessOpen] = useState(false);
    const [isCreateTimeEntryOpen, setIsCreateTimeEntryOpen] = useState(false);

    const canEdit = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.PROJECT_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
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
        <div className="mx-auto w-full max-w-6xl space-y-6 px-8 py-10">
            <div className="flex items-center justify-between">
                <Button asChild variant="ghost">
                    <Link
                        href={`/dashboard/projects?view=${redirectView}${status ? `&status=${status}` : ""}`}
                    >
                        <FaArrowLeftLong className="h-4 w-4" />
                        Back to Projects
                    </Link>
                </Button>

                {canEdit && (
                    <Button
                        onClick={() => setIsCreateTimeEntryOpen(true)}
                        className="gap-2"
                    >
                        <Clock size={16} />
                        Add Time Entry
                    </Button>
                )}
            </div>

            {/* --- Project Details Section --- */}
            <div className="bg-card border-border overflow-hidden rounded-xl border shadow-md">
                {/* Project Header (Variant 2 style) */}
                <div className="bg-muted flex items-center justify-between p-6">
                    <h1 className="text-foreground mr-4 truncate text-2xl font-bold">
                        {project.title}
                    </h1>
                    <div className="flex items-center gap-3">
                        <div
                            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium uppercase ${getStatusClasses(
                                project.status
                            )}`}
                        >
                            {getStatusIcon(project.status)}
                            <span>{project.status}</span>
                        </div>
                        {canEdit && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsUpdateProjectOpen(true)}
                                className="h-8 gap-2"
                            >
                                <Pencil size={14} />
                                Edit Project
                            </Button>
                        )}
                    </div>
                </div>

                <div className="p-6">
                    {project.description && (
                        <p className="text-muted-foreground mb-6 text-sm">
                            {project.description}
                        </p>
                    )}

                    {/* Revenue Highlight Card */}
                    {project.revenue !== null && (
                        <GlassCard className="from-primary/10 to-primary/5 mb-6 bg-gradient-to-br p-4">
                            <div className="flex items-center gap-3">
                                <div className="bg-primary/20 text-primary flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg">
                                    <DollarSign size={20} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h4 className="text-muted-foreground mb-0.5 text-xs font-semibold uppercase tracking-wide">
                                        Project Revenue
                                    </h4>
                                    <div className="text-primary text-xl font-bold">
                                        S${formatNumber(project.revenue)}
                                    </div>
                                </div>
                            </div>
                        </GlassCard>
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
                    {(project.team && project.team.length > 0) || canEdit ? (
                        <div className="border-border mt-8 border-t pt-6">
                            <div className="text-foreground mb-4 flex items-center justify-between">
                                <h3 className="flex items-center gap-2 text-lg font-semibold">
                                    <Users size={20} className="text-primary" />{" "}
                                    Project Team ({project.team?.length ?? 0})
                                </h3>
                                {canEdit && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setIsProjectAccessOpen(true)
                                        }
                                        className="h-8 gap-2"
                                    >
                                        <Pencil size={14} />
                                        Edit Team
                                    </Button>
                                )}
                            </div>
                            {project.team && project.team.length > 0 && (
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
                                                {formatAccessHours(member)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : null}
                </div>
            </div>

            {/* Edit Modals */}
            {canEdit && (
                <>
                    <CreateTimeEntryFromProject
                        open={isCreateTimeEntryOpen}
                        setOpen={setIsCreateTimeEntryOpen}
                        project={project}
                    />
                    <UpdateProject
                        open={isUpdateProjectOpen}
                        setOpen={setIsUpdateProjectOpen}
                        defaultData={project}
                    />
                    <ProjectAccessModal
                        open={isProjectAccessOpen}
                        setOpen={setIsProjectAccessOpen}
                        defaultData={project}
                    />
                </>
            )}

            {/* --- Tasks Section --- */}
            <TasksSection projectId={projectId} />

            {/* --- Submissions Section --- */}
            <SubmissionsSection project={project} />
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

function formatAccessHours(member: ProjectAccess) {
    const sHours = Number(member.sHours ?? "0");
    const nsHours = Number(member.nsHours ?? "0");
    const parts: string[] = [];

    if (sHours > 0) {
        parts.push(`${sHours}h S`);
    }

    if (nsHours > 0) {
        parts.push(`${nsHours}h NS`);
    }

    if (parts.length === 0) {
        return "0h";
    }

    return parts.join(" / ");
}
