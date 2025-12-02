"use client";

import type { Project, Task } from "@gloo-work-portal/api-types";
import { ActivityFeed } from "./activity-feed/activity-feed";
import { TaskWorkspace } from "./task-workspace/task-workspace";

type TaskDetailsLayoutProps = {
    task: Task;
    project: Project;
};

export function TaskDetailsLayout({ task, project }: TaskDetailsLayoutProps) {
    return (
        <div className="mx-auto flex h-full w-full max-w-7xl">
            {/* Left Panel - Task Workspace */}
            <div className="w-2/3">
                <TaskWorkspace task={task} project={project} />
            </div>

            {/* Right Panel - Activity Feed */}
            <div className="w-1/3">
                <ActivityFeed task={task} project={project} />
            </div>
        </div>
    );
}
