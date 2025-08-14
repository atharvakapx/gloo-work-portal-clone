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
            <FormProvider {...methods}>
                <form
                    onSubmit={methods.handleSubmit(onSubmit)}
                    className="mx-auto flex h-full w-full max-w-2xl flex-col gap-6 rounded-2xl p-8 shadow-2xl"
                >
                    <ProjectForm />

                    {/* button */}
                    <Button
                        type="submit"
                        className="mt-4 w-full"
                        size="lg"
                        isLoading={isPending}
                    >
                        Create Project
                    </Button>
                </form>
            </FormProvider>
        </div>
    );
}
