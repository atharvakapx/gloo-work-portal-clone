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

    const methods = useForm({
        resolver: zodResolver(updateProjectSchema),
    });

    useEffect(() => {
        if (fullProjectData && open) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, ...rest } = fullProjectData;

            const cleaned = JSON.parse(JSON.stringify(rest)); // removes undefined

            // Flatten nested client {id, name} to top-level clientId so the
            // form's clientId field is initialized; otherwise methods.reset
            // wipes the value SelectClient writes on mount.
            if (cleaned.client) {
                cleaned.clientId = cleaned.client.id;
                delete cleaned.client;
            }

            // Normalize additionalLinks for form compatibility
            if (!cleaned.additionalLinks) {
                cleaned.additionalLinks = [];
            }

            // Map invoice file objects to fileId for form compatibility
            if (cleaned.invoices) {
                cleaned.invoices = cleaned.invoices.map(
                    (inv: {
                        file?: { id: string } | null;
                        fileId?: string;
                    }) => {
                        const { file, ...invoiceRest } = inv;
                        return {
                            ...invoiceRest,
                            fileId: invoiceRest.fileId ?? file?.id ?? undefined,
                        };
                    }
                );
            }

            methods.reset(cleaned);
        }
    }, [fullProjectData, open, methods]);

    async function onSubmit(data: UpdateProjectSchema) {
        const toast = new ToastNotification("update-project");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        // Strip non-form fields from old invoice data for accurate comparison
        // Use fullProjectData for comparison (has complete data including invoices)
        const compareData = fullProjectData ?? defaultData;

        const normalizeOldInvoices = (invoices: typeof compareData.invoices) =>
            invoices?.map((inv) => ({
                id: inv.id,
                invoiceDate: inv.invoiceDate,
                amount: inv.amount,
                status: inv.status,
                fileId: inv.file?.id ?? undefined,
            }));

        type UpdateProjectKey = keyof UpdateProjectSchema;
        const updatedFields: Partial<UpdateProjectSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateProjectKey;

                // Normalize values for comparison
                const newValue = normalize(data[key]);

                // For invoices, compare against form-compatible shape
                const rawOldValue =
                    key === "invoices"
                        ? normalizeOldInvoices(compareData.invoices)
                        : compareData[key as keyof typeof compareData];
                const oldValue = normalize(rawOldValue);

                // Use deep comparison for arrays/objects, strict equality for primitives
                const isEqual =
                    typeof newValue === "object" || typeof oldValue === "object"
                        ? JSON.stringify(newValue) === JSON.stringify(oldValue)
                        : newValue === oldValue;

                if (!isEqual) {
                    const update = { [key]: data[key] };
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
                            <ProjectForm
                                defaultData={fullProjectData ?? defaultData}
                            />
                        )}
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
