"use client";

import { getColumns } from "@/app/dashboard/projects/[projectId]/tasks/columns";
import { useProjectTasks } from "@/hooks/projects/useProjectTasks";
import { useSession } from "@/lib/auth";
import { sortTasksByUrgencyAndDueDate } from "@/utils/task-sorting";
import {
    PROJECT_ACCESS_TYPES,
    TASK_STATUS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import type { ProjectAccessTypeValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { CheckSquare, ChevronDown, Kanban } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CreateTask } from "../tasks/create-task";

interface TasksSectionProps {
    projectId: string;
    userProjectAccessType: ProjectAccessTypeValue | null;
    currentUserId?: string;
}

export function TasksSection({
    projectId,
    userProjectAccessType,
    currentUserId,
}: TasksSectionProps) {
    const router = useRouter();
    const { data: session } = useSession();
    const { data, isLoading, isError } = useProjectTasks({
        projectId,
        limit: "20",
    });

    // Manager and Team can create tasks, External cannot
    const canCreateTask =
        userProjectAccessType === PROJECT_ACCESS_TYPES.MANAGER ||
        userProjectAccessType === PROJECT_ACCESS_TYPES.TEAM;

    const isAdmin = session?.user.type === USER_TYPES.ADMIN;

    const [showClosed, setShowClosed] = useState(false);

    const columns = useMemo(
        () =>
            getColumns({
                userAccessType: userProjectAccessType ?? undefined,
                currentUserId: currentUserId ?? session?.user.id,
                isAdmin,
            }),
        [userProjectAccessType, currentUserId, session?.user.id, isAdmin]
    );

    const allTasks = useMemo(
        () => sortTasksByUrgencyAndDueDate(data?.tasks ?? []),
        [data?.tasks]
    );

    const { openTasks, closedTasks } = useMemo(() => {
        return {
            openTasks: allTasks.filter((t) => t.status !== TASK_STATUS.CLOSED),
            closedTasks: allTasks.filter(
                (t) => t.status === TASK_STATUS.CLOSED
            ),
        };
    }, [allTasks]);

    if (isLoading) {
        return (
            <div className="flex h-full w-full items-center justify-center">
                <Spinner />
            </div>
        );
    }

    if (isError) {
        return <PageError />;
    }

    return (
        <div className="bg-card border-border space-y-8 rounded-xl border p-6 shadow-sm">
            {/* title | action buttons */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-foreground mb-2 flex items-center gap-2 text-2xl font-bold">
                        <CheckSquare size={24} className="text-primary" />
                        Project Tasks
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Track progress, assign tasks, and manage deliverables
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Link
                        href={`/dashboard/projects/${projectId}/tasks?view=kanban`}
                    >
                        <Button variant={"outline"}>
                            <Kanban className="mr-2 h-4 w-4" />
                            Kanban Board
                        </Button>
                    </Link>

                    {canCreateTask && <CreateTask projectId={projectId} />}
                </div>
            </div>

            <div className="flex h-full w-full flex-col justify-between">
                {/* Open Tasks Table */}
                <div className="overflow-auto">
                    <DataTable
                        columns={columns}
                        data={openTasks}
                        onRowClick={(task) =>
                            router.push(
                                `/dashboard/projects/${projectId}/tasks/${task.id}`
                            )
                        }
                    />
                </div>

                {/* Closed Tasks Section */}
                {closedTasks.length > 0 && (
                    <div className="mt-2">
                        <button
                            type="button"
                            onClick={() => setShowClosed(!showClosed)}
                            className="border-border text-muted-foreground hover:bg-muted/30 flex w-full items-center gap-2 border-t px-4 py-2.5 text-sm font-medium transition-colors"
                        >
                            <ChevronDown
                                size={14}
                                className={cn(
                                    "transition-transform",
                                    showClosed && "rotate-180"
                                )}
                            />
                            View Closed ({closedTasks.length})
                        </button>
                        {showClosed && (
                            <div className="opacity-60">
                                <DataTable
                                    columns={columns}
                                    data={closedTasks}
                                    onRowClick={(task) =>
                                        router.push(
                                            `/dashboard/projects/${projectId}/tasks/${task.id}`
                                        )
                                    }
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
