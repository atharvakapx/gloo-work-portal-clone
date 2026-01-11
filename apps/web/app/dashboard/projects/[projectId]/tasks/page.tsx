"use client";

import { CreateTask } from "@/components/tasks/create-task";
import { RenderTasks } from "@/components/tasks/render-tasks";
import { TaskViewToggle } from "@/components/tasks/task-view-toggle";
import { TasksTable } from "@/components/tasks/tasks-table";
import { useProject } from "@/hooks/projects/useProject";
import { useSession } from "@/lib/auth";
import { PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { parseAsStringEnum, useQueryState } from "nuqs";
import { useMemo, useState } from "react";
import { FaArrowLeftLong } from "react-icons/fa6";

type ViewType = "kanban" | "table";

export default function ProjectTasksPage() {
    const params = useParams();
    const projectId = params.projectId as string;
    const { data: session } = useSession();
    const { data: project } = useProject(projectId);

    const [view, setView] = useQueryState(
        "view",
        parseAsStringEnum<ViewType>(["kanban", "table"]).withDefault("kanban")
    );

    const [searchInput, setSearchInput] = useState("");
    const debouncedSearchInput = useDebounce(searchInput, 250);

    const isExternalUser = useMemo(() => {
        const userProjectAccess = project?.team?.find(
            (member) => member.user.id === session?.user.id
        );
        return userProjectAccess?.accessType === PROJECT_ACCESS_TYPES.EXTERNAL;
    }, [project?.team, session?.user.id]);

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <Button asChild variant="ghost" className="m-4">
                    <Link href={`/dashboard/projects/${projectId}`}>
                        <FaArrowLeftLong className="h-4 w-4" />
                        Back to Project
                    </Link>
                </Button>

                {/* Title and Add Button */}
                <div className="flex w-full justify-between p-8 py-4">
                    <h1 className="text-4xl font-semibold">Tasks</h1>
                    {!isExternalUser && (
                        <div className="flex items-center gap-4">
                            <CreateTask projectId={projectId} />
                        </div>
                    )}
                </div>

                {/* View Toggle*/}
                <div className="flex w-full items-center justify-between gap-4 px-8 pb-6">
                    <TaskViewToggle view={view} onViewChange={setView} />

                    <div className="flex items-center gap-3">
                        {view === "table" && (
                            <div className="flex w-full max-w-80 items-center gap-2">
                                <Search size={20} className="translate-x-10" />
                                <Input
                                    value={searchInput}
                                    onChange={(e) =>
                                        setSearchInput(e.target.value)
                                    }
                                    className="w-full pl-10"
                                    placeholder="Search by project or company name"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="h-full flex-1 overflow-auto">
                {view === "kanban" ? (
                    <div className="p-8 pt-4">
                        <RenderTasks projectId={projectId} />
                    </div>
                ) : (
                    <TasksTable
                        projectId={projectId}
                        searchInput={debouncedSearchInput}
                    />
                )}
            </div>
        </>
    );
}
