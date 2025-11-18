"use client";

import { useInfiniteScrollTrigger } from "@/hooks/general/useInfiniteScrollTrigger";
import { useProjects } from "@/hooks/projects/useProjects";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useSearchParams } from "next/navigation";
import { RenderProject } from "./render-project";

export function ProjectsPage({ searchInput }: { searchInput: string }) {
    const params = useSearchParams();
    const statusFilter = (params.get("status") ??
        "active") as ProjectStatusValue;

    const {
        data,
        isLoading,
        isError,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useProjects({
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

    return (
        <div className="p-8">
            {isLoading ? (
                <PageLoading />
            ) : (
                <div className="flex-1 overflow-auto">
                    <div className="flex w-full flex-col gap-6">
                        {allProjects?.map((p) => (
                            <RenderProject canEdit key={p.id} project={p} />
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
