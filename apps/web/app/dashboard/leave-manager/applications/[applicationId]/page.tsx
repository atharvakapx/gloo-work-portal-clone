"use client";

import {
    useCancelLeaveApplication,
    useLeaveApplicationById,
} from "@/hooks/leaves";
import {
    LEAVE_APPLICATION_STATUS,
    LEAVE_TYPES,
} from "@gloo-work-portal/constants/db";
import type { LeaveApplicationStatusValue } from "@gloo-work-portal/types/db";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { IconArrowLeft, IconDownload } from "@tabler/icons-react";
import { format } from "date-fns";
import { useParams, useRouter } from "next/navigation";

const STATUS_BADGE_VARIANTS: Record<
    LeaveApplicationStatusValue,
    "default" | "secondary" | "destructive" | "outline"
> = {
    [LEAVE_APPLICATION_STATUS.PENDING]: "secondary",
    [LEAVE_APPLICATION_STATUS.APPROVED]: "default",
    [LEAVE_APPLICATION_STATUS.DECLINED]: "destructive",
    [LEAVE_APPLICATION_STATUS.CANCELLED]: "outline",
};

const LEAVE_TYPE_LABELS: Record<string, string> = {
    [LEAVE_TYPES.ANNUAL]: "Annual Leave",
    [LEAVE_TYPES.MEDICAL]: "Medical Leave",
    [LEAVE_TYPES.CHILDCARE]: "Childcare Leave",
    [LEAVE_TYPES.COMPASSIONATE]: "Compassionate Leave",
    [LEAVE_TYPES.NATIONAL_SERVICE]: "National Service Leave",
    [LEAVE_TYPES.NO_PAY]: "No Pay Leave",
    [LEAVE_TYPES.TIME_OFF]: "Time Off",
    [LEAVE_TYPES.OFF_IN_LIEU]: "Off-in-Lieu",
    [LEAVE_TYPES.OTHERS]: "Others",
};

export default function LeaveApplicationDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const applicationId = params.applicationId as string;

    const {
        data: application,
        isLoading,
        isError,
    } = useLeaveApplicationById(applicationId);
    const { mutateAsync: cancelApplication, isPending: isCancelling } =
        useCancelLeaveApplication();

    async function handleCancel() {
        const toast = new ToastNotification("cancel-leave");

        try {
            toast.loading("Cancelling leave application");
            const response = await cancelApplication(applicationId);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave application cancelled successfully!");
            router.push("/dashboard/leave-manager/applications");
        } catch (error) {
            toast.error("Failed to cancel leave application", {
                description: getErrorMessage(error),
            });
        }
    }

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError || !application) {
        return <PageError />;
    }

    // Users can only cancel pending applications (admins can cancel via admin interface)
    const canCancel = application.status === LEAVE_APPLICATION_STATUS.PENDING;

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center justify-between p-8 pb-6">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => router.back()}
                        >
                            <IconArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <h1 className="text-4xl font-semibold">
                                {LEAVE_TYPE_LABELS[application.leaveType]}
                            </h1>
                            <p className="text-muted-foreground mt-1">
                                Application ID: {application.id}
                            </p>
                        </div>
                    </div>

                    <Badge
                        variant={STATUS_BADGE_VARIANTS[application.status]}
                        className="px-4 py-1 text-base"
                    >
                        {application.status.charAt(0).toUpperCase() +
                            application.status.slice(1)}
                    </Badge>
                </div>
            </div>

            <div className="mx-auto max-w-3xl space-y-6 p-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Leave Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                        <div>
                            <p className="text-muted-foreground text-sm">
                                Leave Type
                            </p>
                            <p className="font-medium">
                                {LEAVE_TYPE_LABELS[application.leaveType]}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground text-sm">
                                Duration
                            </p>
                            <p className="font-medium">
                                {application.leaveType === LEAVE_TYPES.TIME_OFF
                                    ? `${application.totalHours} hours`
                                    : `${application.totalDays} day(s)`}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground text-sm">
                                Start Date
                            </p>
                            <p className="font-medium">
                                {format(
                                    new Date(application.startDate),
                                    "MMMM d, yyyy"
                                )}
                                {application.startTime &&
                                    ` at ${application.startTime}`}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground text-sm">
                                End Date
                            </p>
                            <p className="font-medium">
                                {format(
                                    new Date(application.endDate),
                                    "MMMM d, yyyy"
                                )}
                                {application.endTime &&
                                    ` at ${application.endTime}`}
                            </p>
                        </div>
                        {application.isHalfDay && (
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Half Day Period
                                </p>
                                <p className="font-medium capitalize">
                                    {application.halfDayPeriod}
                                </p>
                            </div>
                        )}
                        {application.reason && (
                            <div className="md:col-span-2">
                                <p className="text-muted-foreground text-sm">
                                    Reason
                                </p>
                                <p className="font-medium">
                                    {application.reason}
                                </p>
                            </div>
                        )}
                        {application.othersDescription && (
                            <div className="md:col-span-2">
                                <p className="text-muted-foreground text-sm">
                                    Description
                                </p>
                                <p className="font-medium">
                                    {application.othersDescription}
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Application Information</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                        <div>
                            <p className="text-muted-foreground text-sm">
                                Applied By
                            </p>
                            <p className="font-medium">
                                {application.appliedBy.name || "N/A"}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground text-sm">
                                Applied On
                            </p>
                            <p className="font-medium">
                                {format(
                                    new Date(application.createdAt),
                                    "MMMM d, yyyy 'at' h:mm a"
                                )}
                            </p>
                        </div>
                        {application.approvedBy && (
                            <>
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Approved By
                                    </p>
                                    <p className="font-medium">
                                        {application.approvedBy.name || "N/A"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Approved On
                                    </p>
                                    <p className="font-medium">
                                        {application.approvedAt
                                            ? format(
                                                  new Date(
                                                      application.approvedAt
                                                  ),
                                                  "MMMM d, yyyy 'at' h:mm a"
                                              )
                                            : "N/A"}
                                    </p>
                                </div>
                            </>
                        )}
                        {application.declinedBy && (
                            <>
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Declined By
                                    </p>
                                    <p className="font-medium">
                                        {application.declinedBy.name || "N/A"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Decline Reason
                                    </p>
                                    <p className="font-medium">
                                        {application.declineReason || "N/A"}
                                    </p>
                                </div>
                            </>
                        )}
                        {application.cancelledBy && (
                            <>
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Cancelled By
                                    </p>
                                    <p className="font-medium">
                                        {application.cancelledBy.name || "N/A"}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Cancelled On
                                    </p>
                                    <p className="font-medium">
                                        {application.cancelledAt
                                            ? format(
                                                  new Date(
                                                      application.cancelledAt
                                                  ),
                                                  "MMMM d, yyyy 'at' h:mm a"
                                              )
                                            : "N/A"}
                                    </p>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                {application.documents.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Supporting Documents</CardTitle>
                            <CardDescription>
                                Documents attached to this leave application
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                {application.documents.map((doc) => (
                                    <div
                                        key={doc.id}
                                        className="border-border flex items-center justify-between rounded-lg border p-3"
                                    >
                                        <span className="text-sm">
                                            Document
                                        </span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <a
                                                href={doc.upload.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                <IconDownload className="mr-2 h-4 w-4" />
                                                Download
                                            </a>
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {canCancel && (
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button
                                variant="destructive"
                                className="w-full"
                                isLoading={isCancelling}
                            >
                                Cancel Leave Application
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>
                                    Cancel Leave Application
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to cancel this leave
                                    application? This action cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>
                                    Keep Application
                                </AlertDialogCancel>
                                <AlertDialogAction onClick={handleCancel}>
                                    Cancel Application
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </div>
        </>
    );
}
