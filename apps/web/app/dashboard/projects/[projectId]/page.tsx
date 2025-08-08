"use client";

import { ProjectDetails } from "@/components/projects/project-details";
import { useProject } from "@/hooks/projects/useProject";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useParams } from "next/navigation";

export default function ProjectPage() {
    const params = useParams();
    const projectId = params.projectId as string;
    const { data, isLoading, isError } = useProject(projectId);

    if (isLoading) {
        return <PageLoading />;
    }
    if (isError) {
        return <PageError />;
    }
    if (!data) {
        return null;
    }

    return (
        <div className="h-full w-full overflow-auto">
            <ProjectDetails project={data} />
        </div>
    );
}
