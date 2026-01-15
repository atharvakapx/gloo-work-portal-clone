"use client";

import { useProject } from "@/hooks/projects/useProject";
import { useUpdateProject } from "@/hooks/projects/useUpdateProject";
import type { Project } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateProjectSchema,
    type UpdateProjectSchema,
} from "@gloo-work-portal/validators/project";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { GlassDialogContent } from "@/components/ui/glass";
import { FolderOpen, Loader2 } from "lucide-react";
import { ProjectForm } from "./project-form";

type Props = {
    open: boolean;
    defaultData: Project;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UpdateProject({
    defaultData,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const { mutateAsync } = useUpdateProject();
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch full project data (including invoices) when dialog opens
    const { data: fullProjectData, isLoading: isLoadingProject } = useProject(
        defaultData.id,
        { enabled: open }
    );

    // Use fetched data if available, otherwise fall back to defaultData
    const projectData = fullProjectData ?? defaultData;

    const methods = useForm({
        resolver: zodResolver(updateProjectSchema),
    });

    useEffect(() => {
        if (projectData && open) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, ...rest } = projectData;

            const cleaned = JSON.parse(JSON.stringify(rest)); // removes nulls

            methods.reset(cleaned);
        }
    }, [projectData, open, methods]);

    async function onSubmit(data: UpdateProjectSchema) {
        const toast = new ToastNotification("update-project");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdateProjectKey = keyof UpdateProjectSchema;
        const updatedFields: Partial<UpdateProjectSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateProjectKey;

                // Normalize values for comparison
                const newValue = normalize(data[key]);

                // Access projectData with the specific key
                const oldValue = normalize(
                    projectData[key as keyof typeof projectData]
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
            const payload: Partial<UpdateProjectSchema> & { id: string } = {
                ...updatedFields,
                id: defaultData.id,
            };

            toast.loading("Updating project");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Project updated successfully!");

            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update project", {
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
                        title="Update Project"
                        icon={<FolderOpen className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting || isLoadingProject}
                    >
                        {isLoadingProject ? (
                            <div className="flex min-h-[200px] items-center justify-center">
                                <Loader2 className="text-muted-foreground size-8 animate-spin" />
                            </div>
                        ) : (
                            <ProjectForm defaultData={projectData} />
                        )}
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
