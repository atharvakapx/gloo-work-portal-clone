"use client";

import { columns } from "@/app/dashboard/projects/[projectId]/tasks/columns";
import { PaginationControls } from "@/components/ui/PaginationControls";
import { useProjectTasks } from "@/hooks/projects/useProjectTasks";
import { sortTasksByUrgencyAndDueDate } from "@/utils/task-sorting";
import type { Filter } from "@gloo-work-portal/types/api";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useRouter, useSearchParams } from "next/navigation";

export function TasksTable({
    projectId,
    searchInput,
    filter,
}: {
    projectId: string;
    searchInput: string;
    filter?: Filter;
}) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const sortBy = searchParams.get("sortBy") || "";
    const sortOrder =
        (searchParams.get("sortOrder") as "asc" | "desc") || "asc";
    const page = searchParams.get("page") as string;
    const limit = (searchParams.get("limit") as string) ?? undefined;

    const { data, isLoading, isError } = useProjectTasks({
        projectId,
        limit,
        page,
        search: searchInput
            ? {
                  by: "title",
                  value: searchInput,
              }
            : undefined,
        sort: { by: sortBy, value: sortOrder },
        filter,
    });

    if (isError) {
        return <PageError />;
    }

    if (isLoading) {
        return <PageLoading />;
    }

    const sortedTasks = sortTasksByUrgencyAndDueDate(data?.tasks ?? []);

    return (
        <div className="flex h-full w-full flex-col justify-between p-8">
            {/* Table */}
            <div className="overflow-auto">
                <DataTable
                    columns={columns}
                    data={sortedTasks}
                    onRowClick={(task) =>
                        router.push(
                            `/dashboard/projects/${projectId}/tasks/${task.id}`
                        )
                    }
                />
            </div>

            {/* Pagination */}
            {data && (
                <div className="pt-6">
                    <PaginationControls data={data} limit={limit} />
                </div>
            )}
        </div>
    );
}
