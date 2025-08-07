"use client";

import { useProjects } from "@/hooks/projects/useProjects";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { RenderProject } from "./render-project";

export function RenderProjects() {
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
        <div className="flex w-full flex-col gap-6">
            {data.projects.map((p) => (
                <RenderProject key={p.id} project={p} />
            ))}
        </div>
    );
}
