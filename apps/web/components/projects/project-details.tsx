"use client";

import { useProject } from "@/hooks/projects/useProject";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import type { ProjectAccess } from "@gloo-work-portal/api-types";
import {
    APPS,
    APP_ACCESS_TYPES,
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import type {
    ProjectAccessTypeValue,
    ProjectStatusValue,
} from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import {
    AlignLeft,
    Building2,
    CalendarDays,
    CheckCircle,
    Clock,
    ExternalLink,
    Link2,
    Pencil,
    PlayCircle,
    Receipt,
    User,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import type React from "react";
import { useMemo, useState } from "react";
import { FaArrowLeftLong } from "react-icons/fa6";
import { ExpensesSection } from "./expenses-section";
import { InvoicesSection } from "./invoices-section";
import { ProjectAccess as ProjectAccessModal } from "./project-access";
import { ProjectTimeStats } from "./project-time-stats";
import { SubmissionsSection } from "./submissions-section";
import { TasksSection } from "./tasks-section";
import { UpdateProject } from "./update-project";

/**
 * Get the current user's access level for a project
 */
function getUserProjectAccessType(
    projectTeam: ProjectAccess[] | undefined,
    userId: string | undefined,
    userType: string | undefined
): ProjectAccessTypeValue | null {
    // Admin users are treated as managers
    if (userType === USER_TYPES.ADMIN) {
        return PROJECT_ACCESS_TYPES.MANAGER;
    }

    if (!projectTeam || !userId) {
        return null;
    }

    const userAccess = projectTeam.find((member) => member.user.id === userId);
    return userAccess?.accessType ?? null;
}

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

    // Check if user is app admin
    const isAppAdmin = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.PROJECT_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

    // Get user's project access level
    const userProjectAccessType = useMemo(() => {
        return getUserProjectAccessType(
            project?.team,
            session?.user.id,
            session?.user.type
        );
    }, [project?.team, session?.user.id, session?.user.type]);

    // Determine permissions based on project access level
    const isManager = userProjectAccessType === PROJECT_ACCESS_TYPES.MANAGER;
    // App admins get manager-equivalent privileges on every project in the app.
    const hasManagerPrivileges = isManager || isAppAdmin;

    // Access control flags
    const canEditProject = isAppAdmin; // Only app admins can edit project details
    const canEditTeam = hasManagerPrivileges; // Managers (and app admins) can edit team/access
    const canSeeInvoices = hasManagerPrivileges; // Managers (and app admins) can see invoices
    const canSeeExpenses = hasManagerPrivileges; // Managers (and app admins) can see expenses
    const canSeeEstimates = hasManagerPrivileges; // Managers (and app admins) can see hourly estimates

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    if (!project) {
        return null;
    }

    // Calculate total revenue from invoices (only visible to managers)
    const totalRevenue = canSeeInvoices
        ? (project.invoices || []).reduce(
              (sum, inv) => sum + Number(inv.amount || 0),
              0
          )
        : 0;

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
            </div>

            {/* --- Project Details Section --- */}
            <div className="bg-card border-border overflow-hidden rounded-xl border shadow-md">
                {/* Project Header (Variant 2 style) */}
                <div className="bg-muted flex items-center justify-between p-6">
                    <div className="min-w-0 flex-1">
                        <h1 className="text-foreground mr-4 truncate text-2xl font-bold">
                            {project.title}
                        </h1>
                        {/* Total Revenue - Only visible to managers */}
                        {canSeeInvoices && (
                            <div className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
                                <Receipt size={16} className="text-primary" />
                                <span>
                                    Total Revenue:{" "}
                                    <span className="text-foreground font-semibold">
                                        S${formatNumber(totalRevenue)}
                                    </span>
                                </span>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        <div
                            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium uppercase ${getStatusClasses(
                                project.status
                            )}`}
                        >
                            {getStatusIcon(project.status)}
                            <span>{project.status}</span>
                        </div>
                        {canEditProject && (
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
                    {project.description?.trim() && (
                        <div className="mb-6">
                            <div className="mb-2 flex items-center gap-2">
                                <AlignLeft
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                                <span className="text-muted-foreground text-sm font-medium">
                                    Description
                                </span>
                            </div>
                            <p className="text-foreground whitespace-pre-line text-sm leading-relaxed">
                                {project.description}
                            </p>
                        </div>
                    )}

                    {/* Project Core Details Grid */}
                    <div className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                        <DetailItem
                            icon={
                                <Building2
                                    size={16}
                                    className="text-muted-foreground shrink-0"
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
                    {(project.team && project.team.length > 0) ||
                    canEditTeam ? (
                        <div className="border-border mt-8 border-t pt-6">
                            <div className="text-foreground mb-4 flex items-center justify-between">
                                <h3 className="flex items-center gap-2 text-lg font-semibold">
                                    <Users size={20} className="text-primary" />{" "}
                                    Project Team ({project.team?.length ?? 0})
                                </h3>
                                {canEditTeam && (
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
                                            {/* Hourly estimates only visible to managers */}
                                            {canSeeEstimates && (
                                                <span className="ml-auto flex items-center gap-1 text-xs">
                                                    <Clock
                                                        size={12}
                                                        className="text-muted-foreground"
                                                    />
                                                    {formatAccessHours(member)}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : null}
                </div>
            </div>

            {/* --- Additional Links Section --- */}
            <div className="bg-card border-border space-y-8 rounded-xl border p-6 shadow-sm">
                <div>
                    <h2 className="text-foreground mb-2 flex items-center gap-2 text-2xl font-bold">
                        <Link2 size={24} className="text-primary" />
                        Additional Links
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Quick access links related to this project
                    </p>
                </div>

                {project.additionalLinks &&
                project.additionalLinks.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {project.additionalLinks.map((link, index) => (
                            <div
                                key={index}
                                className="bg-muted/50 border-border rounded-lg border p-4"
                            >
                                <a
                                    href={
                                        link.link.startsWith("http")
                                            ? link.link
                                            : `https://${link.link}`
                                    }
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary flex items-start gap-2 text-sm hover:underline"
                                >
                                    <ExternalLink
                                        size={14}
                                        className="mt-0.5 shrink-0"
                                    />
                                    <span className="break-words">
                                        {link.description || link.link}
                                    </span>
                                </a>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-muted border-border text-muted-foreground rounded-xl border p-6 text-center text-sm">
                        No links added yet.
                    </div>
                )}
            </div>

            {/* --- Tasks Section --- */}
            <TasksSection
                projectId={projectId}
                userProjectAccessType={userProjectAccessType}
            />

            {/* --- Time Stats Section - Only visible to managers --- */}
            {canSeeEstimates && <ProjectTimeStats projectId={projectId} />}

            {/* --- Invoices Section - Only visible to managers --- */}
            {canSeeInvoices && <InvoicesSection project={project} />}

            {/* --- Expenses Section - Only visible to managers --- */}
            {canSeeExpenses && <ExpensesSection projectId={projectId} />}

            {/* --- Submissions Section --- */}
            <SubmissionsSection project={project} />

            {/* Edit Modals */}
            {canEditProject && (
                <>
                    <UpdateProject
                        open={isUpdateProjectOpen}
                        setOpen={setIsUpdateProjectOpen}
                        defaultData={project}
                    />
                </>
            )}
            {canEditTeam && (
                <ProjectAccessModal
                    open={isProjectAccessOpen}
                    setOpen={setIsProjectAccessOpen}
                    defaultData={project}
                />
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

function formatAccessHours(member: ProjectAccess) {
    const bHours = Number(member.bHours ?? "0");
    const nbHours = Number(member.nbHours ?? "0");
    const parts: string[] = [];

    if (bHours > 0) {
        parts.push(`${bHours}h B`);
    }

    if (nbHours > 0) {
        parts.push(`${nbHours}h NB`);
    }

    if (parts.length === 0) {
        return "0h";
    }

    return parts.join(" / ");
}
