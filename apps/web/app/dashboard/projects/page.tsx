"use client";

import { RenderProject } from "@/components/projects/render-project";
import { useUserProjects } from "@/hooks/projects/useUserProjects";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useMemo } from "react";

export default function ProjectsPage() {
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const hasAccess = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.PROJECT_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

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
        <div className="h-full w-full space-y-8 overflow-auto p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Projects</h1>
            </div>

            <div className="flex w-full flex-col gap-6">
                {data.projects.map((p) => (
                    <RenderProject canEdit={hasAccess} key={p.id} project={p} />
                ))}
            </div>
        </div>
    );
}
