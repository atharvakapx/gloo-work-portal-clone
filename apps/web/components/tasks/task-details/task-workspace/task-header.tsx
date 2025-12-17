"use client";

import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import type { Project, Task } from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@gloo-work-portal/ui/components/breadcrumb";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { UpdateTask } from "../../update-task";

type TaskHeaderProps = {
    task: Task;
    project: Project;
};

export function TaskHeader({ task, project }: TaskHeaderProps) {
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);
    const [isUpdateTaskOpen, setIsUpdateTaskOpen] = useState(false);

    const canEdit = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.PROJECT_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.USER,
        });
    }, [user]);

    return (
        <div className="space-y-4">
            {/* breadcrumb navigation */}
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink href="/dashboard/projects">
                            Projects
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbLink
                            href={`/dashboard/projects/${task.projectId}`}
                            className="max-w-40 truncate"
                        >
                            {project.title}
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbLink
                            href={`/dashboard/projects/${task.projectId}/tasks`}
                        >
                            Tasks
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbPage className="max-w-40 truncate">
                            {task.title}
                        </BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>

            {/* TITLES */}
            <div className="space-y-2">
                {/* Project Name */}
                <h1 className="text-muted-foreground text-2xl font-semibold leading-tight">
                    {project.title}
                </h1>

                {/* Task Title with Edit Button */}
                <div className="flex items-start justify-between gap-4">
                    <h2 className="text-foreground flex-1 break-words text-3xl font-bold leading-tight">
                        {task.title}
                    </h2>
                    {canEdit && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsUpdateTaskOpen(true)}
                            className="h-8 flex-shrink-0 gap-2"
                        >
                            <Pencil size={14} />
                            Edit Task
                        </Button>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {canEdit && (
                <UpdateTask
                    open={isUpdateTaskOpen}
                    setOpen={setIsUpdateTaskOpen}
                    defaultData={task}
                />
            )}
        </div>
    );
}
