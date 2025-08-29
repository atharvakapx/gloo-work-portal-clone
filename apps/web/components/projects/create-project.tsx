"use client";

import { useCreateProject } from "@/hooks/projects/useCreateProject";
import { PROJECT_STATUS } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createProjectSchema,
    type CreateProjectSchema,
} from "@gloo-work-portal/validators/project";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { GlassCard } from "@/components/ui/glass";
import { FolderPlus } from "lucide-react";
import { ProjectForm } from "./project-form";

export function CreateProject({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync, isPending } = useCreateProject();

    const methods = useForm({
        resolver: zodResolver(createProjectSchema),
        defaultValues: {
            status: PROJECT_STATUS.ACTIVE,
        },
    });

    async function onSubmit(data: CreateProjectSchema) {
        const toast = new ToastNotification("create-project");

        try {
            toast.loading("Creating project");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Project created successfully!");

            methods.reset();
        } catch (error) {
            toast.error("Failed to create project", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div
            className={cn(
                "max-h-full w-full flex-1 overflow-auto p-6 sm:p-10",
                className
            )}
            {...props}
        >
            <div className="mx-auto w-full max-w-4xl">
                <FormProvider {...methods}>
                    <form onSubmit={methods.handleSubmit(onSubmit)}>
                        {/* Header */}
                        <GlassCard className="mb-6">
                            <div className="flex items-center gap-3">
                                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
                                    <FolderPlus className="size-6" />
                                </div>
                                <div>
                                    <h1 className="text-card-foreground text-3xl font-bold">
                                        Create New Project
                                    </h1>
                                    <p className="text-muted-foreground">
                                        Set up a new project with timeline and
                                        client assignment
                                    </p>
                                </div>
                            </div>
                        </GlassCard>

                        <ProjectForm />

                        {/* Submit Button */}
                        <GlassCard className="mt-6">
                            <Button
                                type="submit"
                                className="bg-primary hover:bg-primary/90 w-full shadow-lg"
                                size="lg"
                                isLoading={isPending}
                            >
                                {isPending
                                    ? "Creating Project..."
                                    : "Create Project"}
                            </Button>
                        </GlassCard>
                    </form>
                </FormProvider>
            </div>
        </div>
    );
}
