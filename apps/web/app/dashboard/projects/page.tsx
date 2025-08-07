"use client";

import { RenderProject } from "@/components/projects/render-project";
import { useUserProjects } from "@/hooks/projects/useUserProjects";
import { useSession } from "@/lib/auth";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";

export default function ProjectsPage() {
    const { data: session } = useSession();

    const { data, isLoading, isError } = useUserProjects({
        userId: session?.user.id as string,
    });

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
        <div className="h-full w-full space-y-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Projects</h1>
            </div>

            <div className="flex w-full flex-col gap-6">
                {data.projects.map((p) => (
                    <RenderProject key={p.id} project={p} />
                ))}
            </div>
        </div>
    );
}
