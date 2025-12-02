"use client";

import { useInfiniteScrollTrigger } from "@/hooks/general/useInfiniteScrollTrigger";
import { useUserProjects } from "@/hooks/projects/useUserProjects";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { RenderProjectGrid } from "./render-project-grid";
import { RenderProjectList } from "./render-project-list";

export function UserProjectsPage({
    searchInput,
    viewMode = "grid",
}: {
    searchInput: string;
    viewMode?: "grid" | "list";
}) {
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);
    const params = useSearchParams();
    const statusFilter = (params.get("status") ??
        "active") as ProjectStatusValue;

    const hasAccess = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.PROJECT_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

    const {
        data,
        isLoading,
        isError,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useUserProjects({
        userId: session?.user.id as string,
        search: {
            by: "title",
            value: searchInput,
        },
        filter: {
            conditions: [
                { field: "status", operator: "eq", value: statusFilter },
            ],
        },
        sort: {
            by: "updatedAt",
            value: "desc",
        },
    });

    const { ref } = useInfiniteScrollTrigger({
        fetchNextPage,
    });

    if (isError) {
        return <PageError />;
    }

    if (!user) {
        return null;
    }

    // flatten the pages, deduplicate, and filter by status
    const allProjects = data?.pages
        .flatMap((page) => page.projects)
        .reduce(
            (unique, project) => {
                if (!unique.find((p) => p.id === project.id)) {
                    unique.push(project);
                }
                return unique;
            },
            [] as (typeof data.pages)[0]["projects"]
        );

    const ViewComponent =
        viewMode === "grid" ? RenderProjectGrid : RenderProjectList;

    return (
        <div className="p-8">
            {isLoading ? (
                <PageLoading />
            ) : (
                <div className="flex-1 overflow-auto">
                    <div
                        className={
                            viewMode === "grid"
                                ? "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                                : "flex w-full flex-col gap-6"
                        }
                    >
                        {allProjects?.map((p) => (
                            <ViewComponent
                                key={p.id}
                                project={p}
                                canEdit={hasAccess}
                            />
                        ))}
                    </div>
                </div>
            )}

            {hasNextPage && (
                <div className="flex justify-center py-4">
                    <button
                        ref={ref}
                        onClick={() => fetchNextPage()}
                        disabled={!hasNextPage || isFetchingNextPage}
                        className="px-4 py-2 text-sm text-gray-400 disabled:opacity-50"
                    >
                        {isFetchingNextPage ? "Loading more..." : "Load More"}
                    </button>
                </div>
            )}
        </div>
    );
}
