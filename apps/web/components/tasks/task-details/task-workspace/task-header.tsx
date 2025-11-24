"use client";

import type { Project, Task } from "@gloo-work-portal/api-types";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@gloo-work-portal/ui/components/breadcrumb";

type TaskHeaderProps = {
    task: Task;
    project: Project;
};

export function TaskHeader({ task, project }: TaskHeaderProps) {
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

                {/* Task Title */}
                <h2 className="text-foreground break-words text-3xl font-bold leading-tight">
                    {task.title}
                </h2>
            </div>
        </div>
    );
}
