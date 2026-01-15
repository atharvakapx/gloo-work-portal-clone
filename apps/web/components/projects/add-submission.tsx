"use client";

import { useCreateProjectSubmission } from "@/hooks/projects/useCreateProjectSubmission";
import type { Project } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createProjectSubmissionSchema,
    type CreateProjectSubmissionSchema,
} from "@gloo-work-portal/validators/project-submission";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { SubmissionForm } from "./submission-form";

type Props = {
    project: Project;
} & React.ComponentProps<"div">;

export function AddSubmission({ project, className, ...props }: Props) {
    const { mutateAsync } = useCreateProjectSubmission();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm({
        resolver: zodResolver(createProjectSubmissionSchema),
        defaultValues: {
            additionalLinks: [],
        },
    });

    async function onSubmit(data: CreateProjectSubmissionSchema) {
        const toast = new ToastNotification("create-project-submission");

        try {
            toast.loading("Creating response request");

            const response = await mutateAsync({
                ...data,
                projectId: project.id,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Response request created successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to create response request", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("flex justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" type="button">
                            <Plus /> Request Response
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Request Response</DialogTitle>
                            </DialogHeader>

                            <SubmissionForm project={project} />

                            <DialogFooter className="mt-4">
                                <DialogClose asChild>
                                    <Button ref={closeRef} variant="outline">
                                        Cancel
                                    </Button>
                                </DialogClose>

                                <Button type="submit">Save changes</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
