import { useDeleteCampaign } from "@/hooks/campaigns/useDeleteCampaign";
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
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
    id: string;
    navigateOnSuccess?: boolean;
} & React.ComponentProps<"button">;

export function DeleteCampaign({
    id,
    navigateOnSuccess = false,
    ...props
}: Props) {
    const [open, setOpen] = useState(false);
    const router = useRouter();

    const { mutateAsync } = useDeleteCampaign();

    async function deleteCampaignHandler() {
        const toast = new ToastNotification("delete-campaign");

        try {
            toast.loading("Deleting campaign");

            const response = await mutateAsync(id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Campaign deleted successfully!");
            setOpen(false);

            if (navigateOnSuccess) {
                router.push("/dashboard/poof");
            }
        } catch (error) {
            toast.error("Failed to delete campaign", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <>
            <Button
                {...props}
                size="icon"
                variant="ghost"
                className="text-muted-foreground hover:bg-muted hover:text-foreground h-8 w-8 flex-shrink-0 p-2"
                onClick={() => setOpen(true)}
            >
                <Trash2 className="h-4 w-4" />
            </Button>

            <div>
                <AlertDialog open={open} onOpenChange={setOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Are you absolutely sure?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will
                                permanently delete this campaign from our
                                servers.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>

                            <AlertDialogAction onClick={deleteCampaignHandler}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}
