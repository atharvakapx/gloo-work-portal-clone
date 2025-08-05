import { useClientProjects } from "@/hooks/clients/useClientProjects";
import type { Project } from "@gloo-work-portal/api-types";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { formatDate } from "@gloo-work-portal/utils/date";
import { useParams } from "next/navigation";

export function ClientProjects() {
    const params = useParams();
    const clientId = params.clientId as string;

    const { data, isLoading, isError } = useClientProjects(clientId);

    if (isLoading) return <Spinner />;

    if (isError) return <PageError />;

    if (!data) return null;

    return (
        <div className="w-full">
            <div className="mx-auto w-full max-w-4xl space-y-6 p-8">
                <h2 className="text-foreground text-xl font-semibold">
                    Projects
                </h2>

                {data.projects.length > 0 ? (
                    <div className="space-y-4">
                        {data.projects.map((project) => (
                            <ProjectCard key={project.id} project={project} />
                        ))}
                    </div>
                ) : (
                    <div className="w-full">
                        <div className="text-muted-foreground mx-auto max-w-4xl p-8 text-center">
                            No projects found for this client.
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function ProjectCard({ project }: { project: Project }) {
    return (
        <div className="bg-card space-y-2 rounded-lg border p-6 shadow-sm">
            <div className="flex items-center justify-between">
                <h3 className="text-foreground text-lg font-bold">
                    {project.title}
                </h3>
                <span
                    className={`rounded-full px-3 py-1 text-sm font-medium ${
                        project.status === "active"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300"
                            : project.status === "completed"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300"
                              : "bg-gray-100 text-gray-600 dark:bg-gray-800/30 dark:text-gray-300"
                    }`}
                >
                    {project.status}
                </span>
            </div>

            <p className="text-muted-foreground text-sm">
                {project.description || <em>No description</em>}
            </p>

            <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-6 text-sm">
                <div>
                    <span className="text-foreground font-medium">Start:</span>{" "}
                    {formatDate(new Date(project.startDate))}
                </div>
                {project.endDate && (
                    <div>
                        <span className="text-foreground font-medium">
                            End:
                        </span>{" "}
                        {formatDate(new Date(project.endDate))}
                    </div>
                )}
                <div>
                    <span className="text-foreground font-medium">
                        Created by:
                    </span>{" "}
                    {project.createdBy.name}
                </div>
            </div>
        </div>
    );
}
