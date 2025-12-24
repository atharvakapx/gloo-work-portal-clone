import { GlassCard } from "@/components/ui/glass";
import { useClientProjects } from "@/hooks/clients/useClientProjects";
import type { Project } from "@gloo-work-portal/api-types";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import {
    Calendar,
    CalendarDays,
    DollarSign,
    FolderOpen,
    User,
} from "lucide-react";
import { useParams } from "next/navigation";

export function ClientProjects() {
    const params = useParams();
    const clientId = params.clientId as string;

    const { data, isLoading, isError } = useClientProjects(clientId);

    if (isLoading) {
        return (
            <div className="flex h-full w-full items-center justify-center">
                <Spinner />
            </div>
        );
    }

    if (isError) return <PageError />;

    if (!data) return null;

    return (
        <div className="mx-auto w-full max-w-6xl space-y-8 px-8 pb-10">
            <div className="space-y-6">
                <h2 className="text-foreground flex items-center gap-2 text-2xl font-bold">
                    <FolderOpen className="text-primary h-6 w-6" />
                    Projects
                </h2>

                {data.projects.length > 0 ? (
                    <div className="space-y-6">
                        {data.projects.map((project) => (
                            <ProjectCard key={project.id} project={project} />
                        ))}
                    </div>
                ) : (
                    <GlassCard className="p-8">
                        <div className="text-muted-foreground text-center">
                            <FolderOpen className="mx-auto mb-4 h-12 w-12 opacity-40" />
                            <p className="text-lg">
                                No projects found for this client.
                            </p>
                        </div>
                    </GlassCard>
                )}
            </div>
        </div>
    );
}

function ProjectCard({ project }: { project: Project }) {
    const getStatusClasses = (status: string) => {
        switch (status) {
            case "active":
                return "bg-green-100 text-green-700 border border-green-200";
            case "completed":
                return "bg-blue-100 text-blue-700 border border-blue-200";
            default:
                return "bg-gray-100 text-gray-700 border border-gray-200";
        }
    };

    return (
        <GlassCard className="p-6">
            <div className="mb-4 flex items-start justify-between">
                <h3 className="text-foreground text-xl font-bold">
                    {project.title}
                </h3>
                <span
                    className={`rounded-full px-3 py-1 text-sm font-medium uppercase ${getStatusClasses(project.status)}`}
                >
                    {project.status}
                </span>
            </div>

            {project.description && (
                <p className="text-muted-foreground mb-6 text-base leading-relaxed">
                    {project.description}
                </p>
            )}

            <div className="grid grid-cols-1 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex items-center gap-2">
                    <Calendar className="text-primary h-4 w-4 flex-shrink-0" />
                    <span className="text-muted-foreground">
                        Start:{" "}
                        <span className="text-foreground font-semibold">
                            {formatDate(new Date(project.startDate))}
                        </span>
                    </span>
                </div>
                {project.endDate && (
                    <div className="flex items-center gap-2">
                        <CalendarDays className="text-primary h-4 w-4 flex-shrink-0" />
                        <span className="text-muted-foreground">
                            End:{" "}
                            <span className="text-foreground font-semibold">
                                {formatDate(new Date(project.endDate))}
                            </span>
                        </span>
                    </div>
                )}
                <div className="flex items-center gap-2">
                    <User className="text-primary h-4 w-4 flex-shrink-0" />
                    <span className="text-muted-foreground">
                        Created by:{" "}
                        <span className="text-foreground font-semibold">
                            {project.createdBy.name}
                        </span>
                    </span>
                </div>
                {project.revenue !== null && (
                    <div className="flex items-center gap-2">
                        <DollarSign className="text-primary h-4 w-4 flex-shrink-0" />
                        <span className="text-muted-foreground">
                            Revenue:{" "}
                            <span className="text-foreground font-semibold">
                                S${formatNumber(project.revenue)}
                            </span>
                        </span>
                    </div>
                )}
            </div>
        </GlassCard>
    );
}
