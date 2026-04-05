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
import React, { useState } from "react";
import { DeleteProject } from "./delete-project";
import { DuplicateProject } from "./duplicate-project";
import { ProjectAccess } from "./project-access";
import { UpdateProject } from "./update-project";

export function RenderProjectList({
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
        <>
            <div className="bg-card border-border overflow-hidden rounded-xl border shadow-md transition-all duration-200 ease-in-out hover:shadow-lg">
                {/* Header with Title, Status, and Actions */}
                <div className="bg-muted flex items-center justify-between p-6">
                    <Link
                        href={`/dashboard/projects/${project.id}?redirectView=list${status ? `&status=${status}` : ""}`}
                        className="min-w-0 flex-grow"
                    >
                        <h3 className="text-foreground truncate text-xl font-bold">
                            {project.title}
                        </h3>
                    </Link>
                    <div className="ml-4 flex flex-shrink-0 items-center gap-2">
                        <div
                            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium uppercase ${getStatusClasses(
                                project.status
                            )}`}
                        >
                            {getStatusIcon(project.status)}
                            <span>{project.status}</span>
                        </div>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Link
                                    href={`/dashboard/projects/${project.id}/tasks`}
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <button
                                        type="button"
                                        className="hover:bg-card text-muted-foreground hover:text-foreground rounded-full p-1.5 transition-colors duration-200"
                                        aria-label="View tasks"
                                    >
                                        <ListTodo className="h-4 w-4" />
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
                                            className="hover:bg-card text-muted-foreground hover:text-foreground rounded-full p-1.5 transition-colors duration-200"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setOpenUpdate(true);
                                            }}
                                            aria-label="Edit project"
                                        >
                                            <Pencil className="h-4 w-4" />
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
                                            className="hover:bg-card text-muted-foreground hover:text-foreground rounded-full p-1.5 transition-colors duration-200"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setOpenDuplicate(true);
                                            }}
                                            aria-label="Duplicate project"
                                        >
                                            <Copy className="h-4 w-4" />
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
                                            className="hover:bg-card text-muted-foreground hover:text-foreground rounded-full p-1.5 transition-colors duration-200"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setOpenAccess(true);
                                            }}
                                            aria-label="Manage project access"
                                        >
                                            <Key className="h-4 w-4" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        Manage Access
                                    </TooltipContent>
                                </Tooltip>

                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div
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

                <div className="p-6">
                    {project.description && (
                        <p className="text-muted-foreground mb-4 line-clamp-2 text-sm">
                            {project.description}
                        </p>
                    )}

                    {/* Project Details Grid */}
                    <div className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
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
                        <div className="border-border mt-6 border-t pt-4">
                            <h4 className="text-foreground mb-3 flex items-center gap-2 text-base font-semibold">
                                <Users size={18} className="text-secondary" />{" "}
                                Team Members ({project.team.length})
                            </h4>
                            <div className="grid grid-cols-1 gap-x-4 gap-y-3">
                                {project.team.map((member) => (
                                    <div
                                        key={member.user.id}
                                        className="text-muted-foreground flex items-center gap-2 text-sm"
                                    >
                                        <User
                                            size={14}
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
                        </div>
                    )}
                </div>
            </div>

            {/* Wrap modals to prevent overlay clicks from bubbling */}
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
        </>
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
