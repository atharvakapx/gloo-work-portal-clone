"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useProject } from "@/hooks/projects/useProject";
import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import { useSession } from "@/lib/auth";
import type { Task } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateTaskSchema,
    type UpdateTaskSchema,
} from "@gloo-work-portal/validators/task";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckSquare } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TaskForm } from "./task-form";

type Props = {
    open: boolean;
    defaultData: Task;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UpdateTask({
    defaultData,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const { data: session } = useSession();
    const { data: project } = useProject(defaultData.projectId);
    const { mutateAsync } = useUpdateTask();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const userAccessType = useMemo(() => {
        const userProjectAccess = project?.team?.find(
            (member) => member.user.id === session?.user.id
        );
        return userProjectAccess?.accessType;
    }, [project?.team, session?.user.id]);

    const methods = useForm({
        resolver: zodResolver(updateTaskSchema),
        defaultValues: {
            additionalLinks: defaultData.additionalLinks ?? [],
            assignees: defaultData.assignees?.map((a) => a.id) ?? [],
        },
    });

    useEffect(() => {
        if (defaultData && open) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, createdBy, ...rest } = defaultData;

            const cleaned = JSON.parse(JSON.stringify(rest)); // removes nulls

            // Convert assignees to just IDs
            if (defaultData.assignees) {
                cleaned.assignees = defaultData.assignees.map((a) => a.id);
            }

            // Convert startTime and endTime from "HH:MM:SS" to "HH:MM" format
            // (database stores HH:MM:SS, but form options use HH:MM)
            if (cleaned.startTime && cleaned.startTime.length > 5) {
                cleaned.startTime = cleaned.startTime.substring(0, 5);
            }
            if (cleaned.endTime && cleaned.endTime.length > 5) {
                cleaned.endTime = cleaned.endTime.substring(0, 5);
            }

            // Normalize estimatedHours so the Scheduling dropdown finds a match.
            // DB returns numeric(5,2) as "0.50"; dropdown values are "0.5".
            if (
                cleaned.estimatedHours != null &&
                cleaned.estimatedHours !== ""
            ) {
                const parsed = parseFloat(String(cleaned.estimatedHours));
                cleaned.estimatedHours = Number.isNaN(parsed)
                    ? null
                    : parsed.toString();
            }

            methods.reset(cleaned);
        }
    }, [defaultData, open, methods]);

    async function onSubmit(data: UpdateTaskSchema) {
        const toast = new ToastNotification("update-task");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdateTaskKey = keyof UpdateTaskSchema;
        const updatedFields: Partial<UpdateTaskSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateTaskKey;

                // Special handling for arrays
                if (key === "assignees" || key === "additionalLinks") {
                    const newValue = JSON.stringify(data[key]);
                    const oldValue = JSON.stringify(
                        key === "assignees"
                            ? defaultData.assignees?.map((a) => a.id)
                            : defaultData[key]
                    );
                    if (newValue !== oldValue) {
                        const update = { [key]: data[key] };
                        Object.assign(updatedFields, update);
                    }
                    continue;
                }

                // Normalize values for comparison
                const newValue = normalize(data[key]);

                // Access defaultData with the specific key
                const oldValue = normalize(
                    defaultData[key as keyof typeof defaultData]
                );

                // If the values are different, add it to the updatedFields object
                if (newValue !== oldValue) {
                    // Create a temporary object with the correct key-value pair
                    const update = { [key]: data[key] };
                    // Use Object.assign to merge the new key-value pair.
                    // This is safer than direct assignment with dynamic keys.
                    Object.assign(updatedFields, update);
                }
            }
        }

        // If nothing changed, notify and exit
        if (Object.keys(updatedFields).length === 0) {
            toast.info("No changes detected.");
            return;
        }

        try {
            setIsSubmitting(true);
            const payload: Partial<UpdateTaskSchema> & { id: string } = {
                ...updatedFields,
                id: defaultData.id,
            };

            toast.loading("Updating task");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Task updated successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update task", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <GlassDialogContent
                        title="Update Task"
                        icon={<CheckSquare className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting}
                    >
                        <TaskForm
                            projectId={defaultData.projectId}
                            defaultData={defaultData}
                            userAccessType={userAccessType}
                            currentUserId={session?.user.id}
                        />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
