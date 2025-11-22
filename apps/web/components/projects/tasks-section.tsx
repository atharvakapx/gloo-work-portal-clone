import { columns } from "@/app/dashboard/projects/[projectId]/tasks/columns";
import { useProjectTasks } from "@/hooks/projects/useProjectTasks";
import { Button } from "@gloo-work-portal/ui/components/button";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { CheckSquare, Kanban, Plus } from "lucide-react";
import Link from "next/link";

export function TasksSection({ projectId }: { projectId: string }) {
    const { data, isLoading, isError } = useProjectTasks({
        projectId,
        limit: "20",
    });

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

                    <Button
                        variant="outline"
                        className="bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Task
                    </Button>
                </div>
            </div>

            <div className="flex h-full w-full flex-col justify-between">
                {/* Table */}
                <div className="overflow-auto">
                    <DataTable
                        columns={columns}
                        data={data?.tasks ?? []}
                        // onRowClick={(task) =>
                        //     router.push(
                        //         `/dashboard/projects/${projectId}?taskId=${task.id}&redirectView=table`
                        //     )
                        // }
                    />
                </div>
            </div>
        </div>
    );
}
