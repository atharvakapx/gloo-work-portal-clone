"use client";

import {
    useAdminCancelLeave,
    useAdminLeaveApplications,
    useApproveLeave,
    useDeclineLeave,
} from "@/hooks/leaves";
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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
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
import Link from "next/link";
import { useState } from "react";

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
    [LEAVE_TYPES.OTHERS]: "Others",
};

function AdminLeaveApplicationCard({
    application,
    onApprove,
    onDecline,
    onCancel,
}: {
    application: LeaveApplication;
    onApprove: (id: string) => void;
    onDecline: (id: string, reason: string) => void;
    onCancel: (id: string) => void;
}) {
    const [showDeclineDialog, setShowDeclineDialog] = useState(false);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [declineReason, setDeclineReason] = useState("");

    const isPending = application.status === LEAVE_APPLICATION_STATUS.PENDING;
    const isApproved = application.status === LEAVE_APPLICATION_STATUS.APPROVED;

    return (
        <>
            <Card>
                <CardHeader className="flex-row items-start justify-between">
                    <div>
                        <CardTitle className="text-lg">
                            {application.user.name || "Unknown User"} -{" "}
                            {LEAVE_TYPE_LABELS[application.leaveType]}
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
                                    View
                                </Link>
                            </Button>
                            {isPending && (
                                <>
                                    <Button
                                        variant="default"
                                        size="sm"
                                        onClick={() =>
                                            onApprove(application.id)
                                        }
                                    >
                                        Approve
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() =>
                                            setShowDeclineDialog(true)
                                        }
                                    >
                                        Decline
                                    </Button>
                                </>
                            )}
                            {isApproved && (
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

            <Dialog
                open={showDeclineDialog}
                onOpenChange={setShowDeclineDialog}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Decline Leave Application</DialogTitle>
                        <DialogDescription>
                            Please provide a reason for declining this leave
                            application.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="reason">Reason</Label>
                            <Input
                                id="reason"
                                value={declineReason}
                                onChange={(e) =>
                                    setDeclineReason(e.target.value)
                                }
                                placeholder="Enter decline reason..."
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowDeclineDialog(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                onDecline(application.id, declineReason);
                                setShowDeclineDialog(false);
                                setDeclineReason("");
                            }}
                            disabled={!declineReason.trim()}
                        >
                            Decline Application
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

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
                            Are you sure you want to cancel this approved leave?
                            This action cannot be undone.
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

export function AdminLeaveApplicationsList() {
    const [statusFilter, setStatusFilter] = useState<
        LeaveApplicationStatusValue | "all"
    >("pending");

    const { data, isLoading, isError } = useAdminLeaveApplications({
        status: statusFilter === "all" ? undefined : statusFilter,
        year: new Date().getFullYear(),
    });

    const { mutateAsync: approveApplication } = useApproveLeave();
    const { mutateAsync: declineApplication } = useDeclineLeave();
    const { mutateAsync: cancelApplication } = useAdminCancelLeave();

    async function handleApprove(id: string) {
        const toast = new ToastNotification("approve-leave");

        try {
            toast.loading("Approving leave application");
            const response = await approveApplication(id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave application approved successfully!");
        } catch (error) {
            toast.error("Failed to approve leave application", {
                description: getErrorMessage(error),
            });
        }
    }

    async function handleDecline(id: string, reason: string) {
        const toast = new ToastNotification("decline-leave");

        try {
            toast.loading("Declining leave application");
            const response = await declineApplication({ id, reason });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave application declined!");
        } catch (error) {
            toast.error("Failed to decline leave application", {
                description: getErrorMessage(error),
            });
        }
    }

    async function handleCancel(id: string) {
        const toast = new ToastNotification("cancel-leave");

        try {
            toast.loading("Cancelling leave application");
            const response = await cancelApplication(id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Leave application cancelled!");
        } catch (error) {
            toast.error("Failed to cancel leave application", {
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
                        <AdminLeaveApplicationCard
                            key={application.id}
                            application={application}
                            onApprove={handleApprove}
                            onDecline={handleDecline}
                            onCancel={handleCancel}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
