"use client";

import { getColumns } from "@/app/dashboard/projects/[projectId]/tasks/columns";
import { PaginationControls } from "@/components/ui/PaginationControls";
import { useProject } from "@/hooks/projects/useProject";
import { useProjectTasks } from "@/hooks/projects/useProjectTasks";
import { useSession } from "@/lib/auth";
import { sortTasksByUrgencyAndDueDate } from "@/utils/task-sorting";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import type { Filter } from "@gloo-work-portal/types/api";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";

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
    const { data: session } = useSession();
    const { data: project } = useProject(projectId);
    const sortBy = searchParams.get("sortBy") || "";
    const sortOrder =
        (searchParams.get("sortOrder") as "asc" | "desc") || "asc";
    const page = searchParams.get("page") as string;
    const limit = (searchParams.get("limit") as string) ?? undefined;

    const isAdmin = session?.user.type === USER_TYPES.ADMIN;

    const userAccessType = useMemo(() => {
        const userProjectAccess = project?.team?.find(
            (member) => member.user.id === session?.user.id
        );
        return userProjectAccess?.accessType;
    }, [project?.team, session?.user.id]);

    const columns = useMemo(
        () =>
            getColumns({
                userAccessType,
                currentUserId: session?.user.id,
                isAdmin,
            }),
        [userAccessType, session?.user.id, isAdmin]
    );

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
