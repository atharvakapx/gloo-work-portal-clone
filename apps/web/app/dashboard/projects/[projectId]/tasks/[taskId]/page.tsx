"use client";

import { TaskDetailsLayout } from "@/components/tasks/task-details/task-details-layout";
import { useProject } from "@/hooks/projects/useProject";
import { useTask } from "@/hooks/tasks/useTask";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useParams } from "next/navigation";

export default function TaskDetailsPage() {
    const params = useParams();
    const taskId = params.taskId as string;
    const projectId = params.projectId as string;

    const { data: task, isLoading, isError } = useTask(taskId);
    const {
        data: project,
        isLoading: isProjectLoading,
        isError: isProjectError,
    } = useProject(projectId);

    if (isLoading || isProjectLoading) {
        return <PageLoading />;
    }

    if (isError || isProjectError || !task || !project) {
        return <PageError />;
    }

    return (
        <div className="h-full flex-1 overflow-auto">
            <TaskDetailsLayout task={task} project={project} />
        </div>
    );
}
