import type { Project } from "@gloo-work-portal/api-types";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { formatDate } from "@gloo-work-portal/utils/date";
import {
    Building2,
    CalendarDays,
    CheckCircle,
    PlayCircle,
    Tag,
    User,
} from "lucide-react";
import Link from "next/link";

export function RenderProject({ project }: { project: Project }) {
    // Function to determine status badge styling based on ProjectStatusValue
    const getStatusClasses = (status: ProjectStatusValue) => {
        switch (status) {
            case "active":
                return "bg-primary/10 text-primary"; // Using primary for active, vibrant
            case "completed":
                return "bg-accent text-accent-foreground"; // Neutral for completed
            default:
                return "bg-muted/10 text-muted-foreground";
        }
    };

    // Function to get status icon
    const getStatusIcon = (status: ProjectStatusValue) => {
        switch (status) {
            case "active":
                return <PlayCircle size={16} />;
            case "completed":
                return <CheckCircle size={16} />;
            default:
                return <Tag size={16} />;
        }
    };

    return (
        <Link
            href={`/dashboard/projects/${project.id}`}
            className="bg-card border-border hover:border-primary cursor-pointer rounded-xl border p-6 shadow-md transition-all duration-200 ease-in-out hover:shadow-lg"
        >
            <div className="mb-4 flex items-center justify-between">
                <h3 className="text-foreground mr-4 truncate text-xl font-semibold">
                    {project.title}
                </h3>
                <div
                    className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium uppercase ${getStatusClasses(
                        project.status
                    )}`}
                >
                    {getStatusIcon(project.status)}
                    <span>{project.status}</span>
                </div>
            </div>

            {project.description && (
                <p className="text-muted-foreground mb-4 line-clamp-2 text-sm">
                    {project.description}
                </p>
            )}

            <div className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                <div className="text-muted-foreground flex items-center gap-2">
                    <Building2 size={16} />
                    <span>
                        Client:{" "}
                        <span className="text-foreground font-medium">
                            {project.client.name}
                        </span>
                    </span>
                </div>
                <div className="text-muted-foreground flex items-center gap-2">
                    <User size={16} />
                    <span>
                        Created By:{" "}
                        <span className="text-foreground font-medium">
                            {project.createdBy.name}
                        </span>
                    </span>
                </div>
                <div className="text-muted-foreground flex items-center gap-2">
                    <CalendarDays size={16} />
                    <span>
                        Start:{" "}
                        <span className="text-foreground font-medium">
                            {formatDate(project.startDate)}
                        </span>
                    </span>
                </div>
                {project.endDate && (
                    <div className="text-muted-foreground flex items-center gap-2">
                        <CalendarDays size={16} />
                        <span>
                            End:{" "}
                            <span className="text-foreground font-medium">
                                {formatDate(project.endDate)}
                            </span>
                        </span>
                    </div>
                )}
            </div>
        </Link>
    );
}
