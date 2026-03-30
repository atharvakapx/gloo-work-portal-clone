import { useUpdateProjectAccess } from "@/hooks/projects/useUpdateProjectAccess";
import type { Project } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createProjectAccessSchema,
    type CreateProjectAccessSchema,
} from "@gloo-work-portal/validators/project-access";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ProjectAccessForm } from "./project-access-form";

type Props = {
    open: boolean;
    defaultData: Project;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function ProjectAccess({
    defaultData,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const closeRef = useRef<HTMLButtonElement | null>(null);
    const { mutateAsync } = useUpdateProjectAccess();

    const mapTeamToItems = (project: Project) =>
        project?.team?.map((t) => ({
            accessType: t.accessType,
            bHours: parseFloat(t.bHours ?? "0"),
            nbHours: parseFloat(t.nbHours ?? "0"),
            userId: t.user.id,
            access: true,
        })) ?? [];

    const methods = useForm<CreateProjectAccessSchema>({
        resolver: zodResolver(createProjectAccessSchema),
        defaultValues: {
            items: mapTeamToItems(defaultData),
        },
    });

    // inside UserAccess component
    useEffect(() => {
        if (defaultData?.team) {
            methods.reset({
                items: mapTeamToItems(defaultData),
            });
        }
    }, [defaultData, open]); // eslint-disable-line

    async function onSubmit(data: CreateProjectAccessSchema) {
        const toast = new ToastNotification("update-project-access");

        try {
            toast.loading("Updating project access");

            const response = await mutateAsync({
                ...data,
                projectId: defaultData.id,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Project access updated successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to update project access", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="p-8 sm:max-w-5xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Manage Project Access</DialogTitle>
                            </DialogHeader>

                            <ProjectAccessForm defaultData={defaultData} />

                            {Object.keys(methods.formState.errors).length >
                                0 && (
                                <p className="mt-2 text-sm text-red-500">
                                    Please fix the errors above before saving.
                                </p>
                            )}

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
