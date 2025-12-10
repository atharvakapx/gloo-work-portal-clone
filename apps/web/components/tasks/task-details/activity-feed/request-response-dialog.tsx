"use client";

import { SubmissionForm } from "@/components/projects/submission-form";
import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateTaskSubmission } from "@/hooks/task-submissions/useCreateTaskSubmission";
import type { Project } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createTaskSubmissionSchema,
    type CreateTaskSubmissionSchema,
} from "@gloo-work-portal/validators/task-submission";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserRound } from "lucide-react";
import { FormProvider, useForm, type Resolver } from "react-hook-form";

type RequestResponseDialogProps = {
    open: boolean;
    onClose: () => void;
    taskId: string;
    project: Project;
};

export function RequestResponseDialog({
    open,
    onClose,
    taskId,
    project,
}: RequestResponseDialogProps) {
    const methods = useForm<CreateTaskSubmissionSchema>({
        resolver: zodResolver(
            createTaskSubmissionSchema
        ) as Resolver<CreateTaskSubmissionSchema>,
        defaultValues: {
            responseBy: "",
            description: "",
            responseDeadline: "",
            fileId: undefined,
            additionalLinks: [],
        },
    });

    const { mutateAsync, isPending } = useCreateTaskSubmission();

    const handleSubmit = async (data: CreateTaskSubmissionSchema) => {
        const toast = new ToastNotification("create-task-submission");

        try {
            toast.loading("Sending response request");
            const response = await mutateAsync({
                ...data,
                taskId,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Request sent!");
            methods.reset();
            onClose();
        } catch (error) {
            toast.error("Unable to create request", {
                description: getErrorMessage(error),
            });
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            {open && (
                <FormProvider {...methods}>
                    <GlassDialogContent
                        title="Add Submission"
                        icon={<UserRound className="size-5" />}
                        maxWidth="4xl"
                        onCancel={onClose}
                        onSubmit={methods.handleSubmit(handleSubmit)}
                        submitText="Save Submission"
                        isSubmitting={isPending}
                    >
                        <SubmissionForm project={project} />
                    </GlassDialogContent>
                </FormProvider>
            )}
        </Dialog>
    );
}
