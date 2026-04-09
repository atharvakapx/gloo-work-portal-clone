"use client";

import type {
    Project,
    ProjectAccess as ProjectAccessType,
} from "@gloo-work-portal/api-types";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { formatDate } from "@gloo-work-portal/utils/date";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@gloo-work-portal/ui/components/tooltip";
import {
    Building2,
    CalendarDays,
    CheckCircle,
    Clock,
    Copy,
    Key,
    ListTodo,
    Pencil,
    PlayCircle,
    Tag,
    User,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { DeleteProject } from "./delete-project";
import { DuplicateProject } from "./duplicate-project";
import { ProjectAccess } from "./project-access";
import { UpdateProject } from "./update-project";

export function RenderProjectGrid({
    project,
    canEdit,
}: {
    project: Project;
    canEdit: boolean;
}) {
    const searchParams = useSearchParams();
    const status = searchParams.get("status");

    const [openUpdate, setOpenUpdate] = useState(false);
    const [openAccess, setOpenAccess] = useState(false);
    const [openDuplicate, setOpenDuplicate] = useState(false);

    const getStatusClasses = (status: ProjectStatusValue) => {
        switch (status) {
            case "active":
                return "bg-primary text-primary-foreground";
            case "completed":
                return "bg-accent text-accent-foreground";
            default:
                return "bg-muted text-muted-foreground";
        }
    };

    const getStatusIcon = (status: ProjectStatusValue) => {
        switch (status) {
            case "active":
                return <PlayCircle size={14} />;
            case "completed":
                return <CheckCircle size={14} />;
            default:
                return <Tag size={14} />;
        }
    };

    return (
        <div>
            <div className="border-border bg-card group flex h-full flex-col overflow-hidden rounded-xl border shadow-sm transition-all duration-200 ease-in-out hover:shadow-md">
                {/* Header */}
                <div className="bg-muted flex items-center justify-between p-4">
                    <Link
                        href={`/dashboard/projects/${project.id}?redirectView=grid${status ? `&status=${status}` : ""}`}
                        className="min-w-0 grow"
                    >
                        <h3 className="text-foreground truncate text-lg font-bold">
                            {project.title}
                        </h3>
                    </Link>
                    <div className="ml-3 flex shrink-0 items-center gap-2">
                        <div
                            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium uppercase ${getStatusClasses(
                                project.status
                            )}`}
                        >
                            {getStatusIcon(project.status)}
                            <span>{project.status}</span>
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-4">
                    {project.description && (
                        <p className="text-muted-foreground mb-3 line-clamp-2 text-xs">
                            {project.description}
                        </p>
                    )}

                    {/* Key Details */}
                    <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                            <Building2
                                size={14}
                                className="text-muted-foreground shrink-0"
                            />
                            <span className="text-foreground truncate font-medium">
                                {project.client.name}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <User
                                size={14}
                                className="text-muted-foreground shrink-0"
                            />
                            <span className="text-muted-foreground truncate text-xs">
                                {project.createdBy.name}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <CalendarDays
                                size={14}
                                className="text-muted-foreground shrink-0"
                            />
                            <span className="text-muted-foreground text-xs">
                                {formatDate(project.startDate)}
                                {project.endDate &&
                                    ` - ${formatDate(project.endDate)}`}
                            </span>
                        </div>
                    </div>

                    {/* Team Members */}
                    {project.team && project.team.length > 0 && (
                        <div className="border-border mt-3 border-t pt-3">
                            <div className="mb-2 flex items-center gap-2">
                                <Users size={14} className="text-secondary" />
                                <span className="text-foreground text-xs font-semibold">
                                    Team ({project.team.length})
                                </span>
                            </div>
                            <div className="space-y-1.5">
                                {project.team.slice(0, 3).map((member) => (
                                    <div
                                        key={member.user.id}
                                        className="text-muted-foreground flex items-center justify-between text-xs"
                                    >
                                        <span className="text-foreground truncate font-medium">
                                            {member.user.name}
                                        </span>
                                        <span className="ml-2 flex items-center gap-1">
                                            <Clock
                                                size={10}
                                                className="text-muted-foreground"
                                            />
                                            {formatAccessHours(member)}
                                        </span>
                                    </div>
                                ))}
                                {project.team.length > 3 && (
                                    <p className="text-muted-foreground text-xs">
                                        +{project.team.length - 3} more
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="border-border mt-auto flex items-center gap-2 border-t pt-4">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Link
                                    href={`/dashboard/projects/${project.id}/tasks`}
                                    className="flex-1"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <button
                                        type="button"
                                        className="hover:bg-muted text-muted-foreground hover:text-foreground w-full rounded-lg p-2 transition-colors duration-200"
                                        aria-label="View tasks"
                                    >
                                        <ListTodo className="mx-auto h-4 w-4" />
                                    </button>
                                </Link>
                            </TooltipTrigger>
                            <TooltipContent>View Tasks</TooltipContent>
                        </Tooltip>
                        {canEdit && (
                            <>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            className="hover:bg-muted text-muted-foreground hover:text-foreground flex-1 rounded-lg p-2 transition-colors duration-200"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setOpenUpdate(true);
                                            }}
                                            aria-label="Edit project"
                                        >
                                            <Pencil className="mx-auto h-4 w-4" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        Edit Project
                                    </TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            className="hover:bg-muted text-muted-foreground hover:text-foreground flex-1 rounded-lg p-2 transition-colors duration-200"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setOpenDuplicate(true);
                                            }}
                                            aria-label="Duplicate project"
                                        >
                                            <Copy className="mx-auto h-4 w-4" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        Duplicate Project
                                    </TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            className="hover:bg-muted text-muted-foreground hover:text-foreground flex-1 rounded-lg p-2 transition-colors duration-200"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setOpenAccess(true);
                                            }}
                                            aria-label="Manage project access"
                                        >
                                            <Key className="mx-auto h-4 w-4" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        Manage Access
                                    </TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div
                                            className="flex-1"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <DeleteProject id={project.id} />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        Delete Project
                                    </TooltipContent>
                                </Tooltip>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Modals */}
            <div onClick={(e) => e.stopPropagation()}>
                <UpdateProject
                    open={openUpdate}
                    defaultData={project}
                    setOpen={(v) => setOpenUpdate(v)}
                />

                <ProjectAccess
                    open={openAccess}
                    defaultData={project}
                    setOpen={(v) => setOpenAccess(v)}
                />

                <DuplicateProject
                    projectId={project.id}
                    projectTitle={project.title}
                    open={openDuplicate}
                    onOpenChange={setOpenDuplicate}
                />
            </div>
        </div>
    );
}

function formatAccessHours(member: ProjectAccessType) {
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
