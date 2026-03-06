"use client";

import {
    useCancelLeaveApplication,
    useLeaveApplications,
    useUpdateLeaveApplication,
} from "@/hooks/leaves";
import type { UpdateLeaveApplicationSchema } from "@gloo-work-portal/validators/leave";
import { EditLeaveApplicationDialog } from "./edit-leave-application-dialog";
import type { LeaveApplication } from "@gloo-work-portal/api-types";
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { format } from "date-fns";
import { useState } from "react";
import Link from "next/link";

type LeaveApplicationsListProps = {
    userId: string;
};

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

function LeaveApplicationCard({
    application,
    onCancel,
    onEdit,
}: {
    application: LeaveApplication;
    onCancel: (id: string) => void;
    onEdit: (application: LeaveApplication) => void;
}) {
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const canCancel =
        application.status === LEAVE_APPLICATION_STATUS.PENDING ||
        application.status === LEAVE_APPLICATION_STATUS.APPROVED;
    const canEdit = application.status === LEAVE_APPLICATION_STATUS.PENDING;

    return (
        <>
            <Card>
                <CardHeader className="flex-row items-start justify-between">
                    <div>
                        <CardTitle className="text-lg">
                            {LEAVE_TYPE_LABELS[application.leaveType] ||
                                application.leaveType}
                        </CardTitle>
                        <CardDescription>
                            {format(
                                new Date(application.startDate),
                                "MMM d, yyyy"
                            )}
                            {application.startDate !== application.endDate &&
                                ` - ${format(new Date(application.endDate), "MMM d, yyyy")}`}
                        </CardDescription>
                    </div>
                    <Badge variant={STATUS_BADGE_VARIANTS[application.status]}>
                        {application.status.charAt(0).toUpperCase() +
                            application.status.slice(1)}
                    </Badge>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-between">
                        <div className="text-muted-foreground text-sm">
                            <p>
                                Duration:{" "}
                                {application.leaveType === LEAVE_TYPES.TIME_OFF
                                    ? `${application.totalHours} hours`
                                    : `${application.totalDays} day(s)`}
                            </p>
                            {application.reason && (
                                <p className="mt-1">
                                    Reason: {application.reason}
                                </p>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link
                                    href={`/dashboard/leave-manager/applications/${application.id}`}
                                >
                                    View Details
                                </Link>
                            </Button>
                            {canEdit && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onEdit(application)}
                                >
                                    Edit
                                </Button>
                            )}
                            {canCancel && (
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => setShowCancelDialog(true)}
                                >
                                    Cancel
                                </Button>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <AlertDialog
                open={showCancelDialog}
                onOpenChange={setShowCancelDialog}
            >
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
                        <AlertDialogCancel>Keep Application</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                onCancel(application.id);
                                setShowCancelDialog(false);
                            }}
                        >
                            Cancel Application
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

export function LeaveApplicationsList({ userId }: LeaveApplicationsListProps) {
    const [statusFilter, setStatusFilter] = useState<
        LeaveApplicationStatusValue | "all"
    >("all");
    const [editingApplication, setEditingApplication] =
        useState<LeaveApplication | null>(null);

    const { data, isLoading, isError } = useLeaveApplications({
        userId,
        status: statusFilter === "all" ? undefined : statusFilter,
        year: new Date().getFullYear(),
    });

    const { mutateAsync: cancelApplication } = useCancelLeaveApplication();
    const { mutateAsync: updateApplication, isPending: isUpdating } =
        useUpdateLeaveApplication();

    async function handleCancel(id: string) {
        const toast = new ToastNotification("cancel-leave");

        try {
            toast.loading("Cancelling leave application");
            const response = await cancelApplication(id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave application cancelled successfully!");
        } catch (error) {
            toast.error("Failed to cancel leave application", {
                description: getErrorMessage(error),
            });
        }
    }

    async function handleEdit(data: UpdateLeaveApplicationSchema) {
        if (!editingApplication) return;

        const toast = new ToastNotification("edit-leave");

        try {
            toast.loading("Updating leave application");
            const response = await updateApplication({
                id: editingApplication.id,
                ...data,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave application updated successfully!");
            setEditingApplication(null);
        } catch (error) {
            toast.error("Failed to update leave application", {
                description: getErrorMessage(error),
            });
        }
    }

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-4">
                <Select
                    value={statusFilter}
                    onValueChange={(value) =>
                        setStatusFilter(
                            value as LeaveApplicationStatusValue | "all"
                        )
                    }
                >
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value={LEAVE_APPLICATION_STATUS.PENDING}>
                            Pending
                        </SelectItem>
                        <SelectItem value={LEAVE_APPLICATION_STATUS.APPROVED}>
                            Approved
                        </SelectItem>
                        <SelectItem value={LEAVE_APPLICATION_STATUS.DECLINED}>
                            Declined
                        </SelectItem>
                        <SelectItem value={LEAVE_APPLICATION_STATUS.CANCELLED}>
                            Cancelled
                        </SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {data?.applications.length === 0 ? (
                <div className="py-12 text-center">
                    <p className="text-muted-foreground">
                        No leave applications found.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {data?.applications.map((application) => (
                        <LeaveApplicationCard
                            key={application.id}
                            application={application}
                            onCancel={handleCancel}
                            onEdit={setEditingApplication}
                        />
                    ))}
                </div>
            )}

            {/* Edit Dialog */}
            {editingApplication && (
                <EditLeaveApplicationDialog
                    key={editingApplication.id}
                    open={!!editingApplication}
                    onClose={() => setEditingApplication(null)}
                    application={editingApplication}
                    onSubmit={handleEdit}
                    isLoading={isUpdating}
                />
            )}
        </div>
    );
}
