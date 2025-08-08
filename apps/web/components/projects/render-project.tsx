import type { Project } from "@gloo-work-portal/api-types";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { formatDate } from "@gloo-work-portal/utils/date";
import {
    Building2,
    CalendarDays,
    CheckCircle,
    Clock,
    Key,
    Pencil,
    PlayCircle,
    Tag,
    User,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProjectAccess } from "./project-access";
import { UpdateProject } from "./update-project";

export function RenderProject({
    project,
    canEdit,
}: {
    project: Project;
    canEdit: boolean;
}) {
    const [openUpdate, setOpenUpdate] = useState(false);
    const [openAccess, setOpenAccess] = useState(false);

    const getStatusClasses = (status: ProjectStatusValue) => {
        switch (status) {
            case "active":
                return "text-primary border border-primary/20 bg-primary/5";
            case "completed":
                return "text-accent-foreground border border-accent/20 bg-accent/5";
            default:
                return "text-muted-foreground border border-muted/20 bg-muted/5";
        }
    };

    const getStatusIcon = (status: ProjectStatusValue) => {
        switch (status) {
            case "active":
                return <PlayCircle size={12} />;
            case "completed":
                return <CheckCircle size={12} />;
            default:
                return <Tag size={12} />;
        }
    };

    return (
        <>
            <div className="bg-card border-border hover:border-primary/50 rounded-xl border p-5 shadow-sm transition-all duration-200 ease-in-out hover:shadow-md">
                {/* Title, Status, and Actions */}
                <div className="mb-3 flex items-center justify-between">
                    <div className="flex min-w-0 flex-grow items-center gap-3">
                        <Link
                            href={`/dashboard/projects/${project.id}`}
                            className="text-foreground block min-w-0 flex-grow truncate text-lg font-semibold"
                        >
                            {project.title}
                        </Link>
                        <div
                            className={`flex flex-shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium uppercase ${getStatusClasses(
                                project.status
                            )}`}
                        >
                            {getStatusIcon(project.status)}
                            <span>{project.status}</span>
                        </div>
                    </div>
                    {canEdit && (
                        <div className="ml-3 flex flex-shrink-0 items-center gap-1">
                            <button
                                type="button"
                                className="hover:bg-muted text-muted-foreground hover:text-foreground rounded-full p-1 transition-colors duration-200"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setOpenUpdate(true);
                                }}
                                aria-label="Edit project"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                className="hover:bg-muted text-muted-foreground hover:text-foreground rounded-full p-1 transition-colors duration-200"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setOpenAccess(true);
                                }}
                                aria-label="Manage project access"
                            >
                                <Key className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    )}
                </div>

                {project.description && (
                    <p className="text-muted-foreground mb-3 line-clamp-2 text-xs">
                        {project.description}
                    </p>
                )}

                {/* Project Details */}
                <div className="mb-3 grid grid-cols-1 gap-x-3 gap-y-2 text-xs sm:grid-cols-2">
                    <DetailItemVariant5
                        icon={Building2}
                        label="Client"
                        value={project.client.name}
                    />
                    <DetailItemVariant5
                        icon={User}
                        label="Created By"
                        value={project.createdBy.name}
                    />
                    <DetailItemVariant5
                        icon={CalendarDays}
                        label="Start Date"
                        value={formatDate(project.startDate)}
                    />
                    {project.endDate && (
                        <DetailItemVariant5
                            icon={CalendarDays}
                            label="End Date"
                            value={formatDate(project.endDate)}
                        />
                    )}
                </div>

                {/* Team Members Section */}
                {project.team && project.team.length > 0 && (
                    <div className="border-border mt-3 border-t pt-3">
                        <h4 className="text-foreground mb-2 flex items-center gap-2 text-sm font-semibold">
                            <Users size={16} className="text-primary" /> Team (
                            {project.team.length})
                        </h4>
                        <div className="grid grid-cols-1 gap-x-3 gap-y-1.5 sm:grid-cols-2">
                            {project.team.map((member) => (
                                <div
                                    key={member.user.id}
                                    className="text-muted-foreground flex items-center gap-1.5 text-xs"
                                >
                                    <User size={12} className="flex-shrink-0" />
                                    <span className="text-foreground truncate font-medium">
                                        {member.user.name}
                                    </span>
                                    <span className="ml-auto flex items-center gap-1 text-xs">
                                        <Clock
                                            size={10}
                                            className="text-muted-foreground"
                                        />
                                        {member.noOfHours}h
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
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
            </div>
        </>
    );
}

// Custom DetailItem for this variant due to smaller text size
function DetailItemVariant5({
    icon: Icon,
    label,
    value,
}: {
    icon: any;
    label: string;
    value: string | null;
}) {
    return (
        <div className="flex items-center gap-1.5">
            <Icon size={14} className="text-muted-foreground flex-shrink-0" />
            <span className="text-muted-foreground text-xs">
                {label}:{" "}
                <span className="text-foreground break-words font-medium">
                    {value ?? "N/A"}
                </span>
            </span>
        </div>
    );
}
