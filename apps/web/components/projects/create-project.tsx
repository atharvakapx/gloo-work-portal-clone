"use client";

import { GlassCard } from "@/components/ui/glass";
import { useCreateProject } from "@/hooks/projects/useCreateProject";
import { PROJECT_STATUS, PROJECT_TYPE } from "@gloo-work-portal/constants/db";
import type { ProjectTypeValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createProjectSchema,
    type CreateProjectSchema,
} from "@gloo-work-portal/validators/project";
import { zodResolver } from "@hookform/resolvers/zod";
import { FolderPlus } from "lucide-react";
import { parseAsString, parseAsStringEnum, useQueryState } from "nuqs";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ProjectForm } from "./project-form";

export function CreateProject({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync, isPending } = useCreateProject();

    // Parse query params using nuqs
    const [titleFromQuery, setTitleFromQuery] = useQueryState(
        "title",
        parseAsString
    );
    const [typeFromQuery, setTypeFromQuery] = useQueryState(
        "type",
        parseAsStringEnum<ProjectTypeValue>(Object.values(PROJECT_TYPE))
    );
    const [, setFromLeadId] = useQueryState("fromLead", parseAsString);

    const methods = useForm({
        resolver: zodResolver(createProjectSchema),
        defaultValues: {
            status: PROJECT_STATUS.ACTIVE,
            title: titleFromQuery ?? "",
            type: typeFromQuery ?? PROJECT_TYPE.PROJECT,
            additionalLinks: [],
            invoices: [],
        },
    });

    // Sync query params to form
    useEffect(() => {
        if (titleFromQuery) {
            methods.setValue("title", titleFromQuery);
        }

        if (typeFromQuery) {
            methods.setValue("type", typeFromQuery);
        }
    }, [titleFromQuery, typeFromQuery, methods]);

    async function onSubmit(data: CreateProjectSchema) {
        const toast = new ToastNotification("create-project");

        try {
            toast.loading("Creating project");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Project created successfully!");

            // Clear URL params and reset form
            await Promise.all([
                setTitleFromQuery(null),
                setTypeFromQuery(null),
                setFromLeadId(null),
            ]);
            methods.reset({
                status: PROJECT_STATUS.ACTIVE,
                title: "",
                type: PROJECT_TYPE.PROJECT,
                clientId: "",
                description: "",
                additionalLinks: [],
                invoices: [],
            });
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
