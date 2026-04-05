"use client";

import { useDuplicateProject } from "@/hooks/projects/useDuplicateProject";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { useState } from "react";

type DuplicateProjectProps = {
    projectId: string;
    projectTitle: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export function DuplicateProject({
    projectId,
    projectTitle,
    open,
    onOpenChange,
}: DuplicateProjectProps) {
    const [includeTasks, setIncludeTasks] = useState(false);
    const { mutateAsync, isPending } = useDuplicateProject();

    async function handleDuplicate() {
        const toast = new ToastNotification("duplicate-project");

        try {
            toast.loading("Duplicating project...");

            const response = await mutateAsync({
                projectId,
                includeTasks,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Project duplicated successfully!");
            setIncludeTasks(false);
            onOpenChange(false);
        } catch (error) {
            toast.error("Failed to duplicate project", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Duplicate Project</AlertDialogTitle>
                    <AlertDialogDescription>
                        A copy of &quot;{projectTitle}&quot; will be created
                        with status set to &quot;Active&quot;.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="flex items-center gap-3 px-1">
                    <Checkbox
                        id="includeTasks"
                        checked={includeTasks}
                        onCheckedChange={(checked) =>
                            setIncludeTasks(Boolean(checked))
                        }
                    />
                    <Label htmlFor="includeTasks" className="text-sm">
                        Include tasks and subtasks
                    </Label>
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleDuplicate}
                        disabled={isPending}
                    >
                        {isPending ? "Duplicating..." : "Duplicate"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
