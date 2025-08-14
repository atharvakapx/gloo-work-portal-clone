"use client";

import { RenderProject } from "@/components/projects/render-project";
import { useProjects } from "@/hooks/projects/useProjects";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";

export default function AllProjectsPage() {
    const { data, isLoading, isError } = useProjects();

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
        <div className="h-full w-full space-y-8 overflow-auto p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">All Projects</h1>
            </div>

            <div className="flex w-full flex-col gap-6">
                {data.projects.map((p) => (
                    <RenderProject canEdit key={p.id} project={p} />
                ))}
            </div>
        </div>
    );
}
