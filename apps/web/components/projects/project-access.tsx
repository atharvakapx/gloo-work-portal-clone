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
import type { z } from "zod";

type ProjectAccessFormValues = z.input<typeof createProjectAccessSchema>;
import {
    ProjectAccessFieldsProvider,
    ProjectAccessForm,
    ProjectAccessFormActions,
} from "./project-access-form";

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

    const mapTeamToDepartments = (project: Project) =>
        project?.teamDepartments?.map((d) => ({
            departmentId: d.department.id,
            bHours: parseFloat(d.bHours ?? "0"),
            nbHours: parseFloat(d.nbHours ?? "0"),
            access: true,
        })) ?? [];

    const methods = useForm<ProjectAccessFormValues>({
        resolver: zodResolver(createProjectAccessSchema),
        defaultValues: {
            items: mapTeamToItems(defaultData),
            departments: mapTeamToDepartments(defaultData),
        },
    });

    // inside UserAccess component
    useEffect(() => {
        if (defaultData?.team || defaultData?.teamDepartments) {
            methods.reset({
                items: mapTeamToItems(defaultData),
                departments: mapTeamToDepartments(defaultData),
            });
        }
    }, [defaultData, open]); // eslint-disable-line

    async function onSubmit(data: ProjectAccessFormValues) {
        const toast = new ToastNotification("update-project-access");

        const payload: CreateProjectAccessSchema = {
            items: data.items ?? [],
            departments: data.departments ?? [],
        };

        try {
            toast.loading("Updating project access");

            const response = await mutateAsync({
                ...payload,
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
                    <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-5xl">
                        <form
                            onSubmit={methods.handleSubmit(onSubmit)}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <ProjectAccessFieldsProvider>
                                <DialogHeader className="px-8 pb-4 pt-8">
                                    <DialogTitle>
                                        Manage Project Access
                                    </DialogTitle>
                                </DialogHeader>

                                <div className="min-h-0 flex-1 overflow-y-auto px-8 py-4">
                                    <ProjectAccessForm
                                        defaultData={defaultData}
                                    />

                                    {Object.keys(methods.formState.errors)
                                        .length > 0 && (
                                        <p className="mt-2 text-sm text-red-500">
                                            Please fix the errors above before
                                            saving.
                                        </p>
                                    )}
                                </div>

                                <DialogFooter className="bg-background flex-shrink-0 flex-row items-center justify-between gap-2 border-t px-8 py-4 sm:justify-between">
                                    <ProjectAccessFormActions />

                                    <div className="flex gap-2">
                                        <DialogClose asChild>
                                            <Button
                                                ref={closeRef}
                                                variant="outline"
                                            >
                                                Cancel
                                            </Button>
                                        </DialogClose>

                                        <Button type="submit">
                                            Save changes
                                        </Button>
                                    </div>
                                </DialogFooter>
                            </ProjectAccessFieldsProvider>
                        </form>
                    </DialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
