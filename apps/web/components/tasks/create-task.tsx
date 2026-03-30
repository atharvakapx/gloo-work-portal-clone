"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useProject } from "@/hooks/projects/useProject";
import { useCreateProjectTask } from "@/hooks/projects/useCreateProjectTask";
import { useSession } from "@/lib/auth";
import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createTaskSchema,
    type CreateTaskSchema,
} from "@gloo-work-portal/validators/task";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckSquare, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TaskForm } from "./task-form";

type Props = React.ComponentProps<"div"> & {
    projectId: string;
    parentTaskId?: string; // Optional: for creating subtasks
    triggerText?: string; // Optional: custom button text
};

export function CreateTask({
    projectId,
    parentTaskId,
    triggerText = "Add Task",
    className,
    ...props
}: Props) {
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { data: session } = useSession();
    const { data: project } = useProject(projectId);
    const { mutateAsync } = useCreateProjectTask();

    const userAccessType = useMemo(() => {
        const userProjectAccess = project?.team?.find(
            (member) => member.user.id === session?.user.id
        );
        return userProjectAccess?.accessType;
    }, [project?.team, session?.user.id]);

    const methods = useForm({
        resolver: zodResolver(createTaskSchema),
        defaultValues: {
            additionalLinks: [],
            assignees: [],
            isUrgent: false,
            isBillable: true,
            status: TASK_STATUS.NEW,
            parentTaskId: parentTaskId || undefined,
        },
    });

    async function onSubmit(data: CreateTaskSchema) {
        const toast = new ToastNotification(
            parentTaskId ? "create-subtask" : "create-task"
        );

        try {
            setIsSubmitting(true);
            toast.loading(parentTaskId ? "Creating subtask" : "Creating task");

            const response = await mutateAsync({
                ...data,
                projectId,
                parentTaskId: parentTaskId || undefined,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success(
                parentTaskId
                    ? "Subtask created successfully!"
                    : "Task created successfully!"
            );
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create task", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex", className)} {...props}>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button variant="outline" type="button">
                        <Plus className="mr-2 size-4" /> {triggerText}
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title={
                                parentTaskId
                                    ? "Add New Subtask"
                                    : "Add New Task"
                            }
                            icon={<CheckSquare className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText={
                                parentTaskId ? "Create Subtask" : "Create Task"
                            }
                            isSubmitting={isSubmitting}
                        >
                            <TaskForm
                                projectId={projectId}
                                userAccessType={userAccessType}
                                currentUserId={session?.user.id}
                            />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
