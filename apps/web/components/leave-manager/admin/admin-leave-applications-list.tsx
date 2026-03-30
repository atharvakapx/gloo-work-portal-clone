"use client";

import { useInfiniteScrollTrigger } from "@/hooks/general/useInfiniteScrollTrigger";
import {
    useAdminCancelLeave,
    useAdminLeaveApplications,
    useAdminUpdateLeaveApplication,
    useApproveLeave,
    useDeclineLeave,
} from "@/hooks/leaves";
import type { UpdateLeaveApplicationSchema } from "@gloo-work-portal/validators/leave";
import { EditLeaveApplicationDialog } from "../edit-leave-application-dialog";
import type { LeaveApplication } from "@gloo-work-portal/api-types";
import {
    LEAVE_APPLICATION_STATUS,
    LEAVE_TYPES,
} from "@gloo-work-portal/constants/db";
import type { LeaveApplicationStatusValue } from "@gloo-work-portal/types/db";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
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
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { IconCalendar, IconLoader2, IconUser } from "@tabler/icons-react";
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
    [LEAVE_TYPES.OFF_IN_LIEU]: "Off-in-Lieu",
    [LEAVE_TYPES.OTHERS]: "Others",
};

function AdminLeaveApplicationCard({
    application,
    onApprove,
    onDecline,
    onEdit,
    onCancel,
}: {
    application: LeaveApplication;
    onApprove: (id: string) => void;
    onDecline: (id: string, reason: string) => void;
    onEdit: (application: LeaveApplication) => void;
    onCancel: (id: string) => void;
}) {
    const [showDeclineDialog, setShowDeclineDialog] = useState(false);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [declineReason, setDeclineReason] = useState("");

    const isPending = application.status === LEAVE_APPLICATION_STATUS.PENDING;
    const isApproved = application.status === LEAVE_APPLICATION_STATUS.APPROVED;

    const handleButtonClick = (e: React.MouseEvent, action: () => void) => {
        e.stopPropagation();
        e.preventDefault();
        action();
    };

    return (
        <>
            <Link
                href={`/dashboard/leave-manager/applications/${application.id}`}
                className="bg-card/50 border-border/50 hover:border-primary/40 hover:bg-card/80 group relative flex h-full min-h-[240px] cursor-pointer flex-col rounded-2xl border shadow-sm backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg"
            >
                {/* Card Header */}
                <div className="flex w-full items-start justify-between gap-3 p-5 sm:p-6">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                        <div className="from-primary/20 to-primary/10 border-primary/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br transition-transform duration-200 group-hover:scale-110 sm:h-12 sm:w-12">
                            <IconUser
                                className="text-primary group-hover:text-primary"
                                size={18}
                            />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h3 className="text-card-foreground group-hover:text-primary line-clamp-1 min-w-0 text-base font-bold transition-colors duration-200 sm:text-lg">
                                {application.user.name || "Unknown User"}
                            </h3>
                        </div>
                    </div>
                    {/* Status Badge */}
                    <Badge
                        variant={STATUS_BADGE_VARIANTS[application.status]}
                        className="bg-primary/10 text-primary border-primary/20 shrink-0 rounded-full border px-3 py-1 text-xs font-semibold"
                    >
                        {application.status.charAt(0).toUpperCase() +
                            application.status.slice(1)}
                    </Badge>
                </div>

                {/* Card Body */}
                <div className="flex w-full min-w-0 flex-1 flex-col items-start space-y-3 px-5 pb-5 sm:px-6 sm:pb-6">
                    {/* Leave Type */}
                    <div className="text-muted-foreground group-hover:text-card-foreground bg-muted/30 flex w-full min-w-0 items-center gap-3 rounded-lg p-3 text-sm transition-colors duration-200">
                        <IconCalendar
                            size={14}
                            className="text-primary/70 shrink-0"
                        />
                        <span className="min-w-0 truncate font-medium">
                            {LEAVE_TYPE_LABELS[application.leaveType]}
                        </span>
                    </div>

                    {/* Date Range */}
                    <div className="text-muted-foreground group-hover:text-card-foreground flex w-full min-w-0 items-center gap-3 text-sm transition-colors duration-200">
                        <div className="bg-primary/20 h-3 w-3 shrink-0 rounded-full"></div>
                        <span className="min-w-0 truncate">
                            {format(
                                new Date(application.startDate),
                                "MMM d, yyyy"
                            )}
                            {application.startDate !== application.endDate &&
                                ` - ${format(
                                    new Date(application.endDate),
                                    "MMM d, yyyy"
                                )}`}
                        </span>
                    </div>

                    {/* Duration */}
                    <div className="text-muted-foreground group-hover:text-card-foreground flex w-full min-w-0 items-center gap-3 text-sm transition-colors duration-200">
                        <div className="bg-primary/20 h-3 w-3 shrink-0 rounded-full"></div>
                        <span className="min-w-0 truncate">
                            {application.leaveType === LEAVE_TYPES.TIME_OFF
                                ? `${application.totalHours} hours`
                                : `${application.totalDays} day(s)`}
                        </span>
                    </div>
                </div>

                {/* Action Buttons - Only for Pending */}
                {isPending && (
                    <div className="flex gap-2 px-5 pb-5 sm:px-6 sm:pb-6">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) =>
                                handleButtonClick(e, () => onEdit(application))
                            }
                        >
                            Edit
                        </Button>
                        <Button
                            variant="default"
                            size="sm"
                            onClick={(e) =>
                                handleButtonClick(e, () =>
                                    onApprove(application.id)
                                )
                            }
                            className="flex-1"
                        >
                            Approve
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={(e) =>
                                handleButtonClick(e, () =>
                                    setShowDeclineDialog(true)
                                )
                            }
                            className="flex-1"
                        >
                            Decline
                        </Button>
                    </div>
                )}

                {/* Cancel Button - Only for Approved */}
                {isApproved && (
                    <div className="flex gap-2 px-5 pb-5 sm:px-6 sm:pb-6">
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={(e) =>
                                handleButtonClick(e, () =>
                                    setShowCancelDialog(true)
                                )
                            }
                        >
                            Cancel Leave
                        </Button>
                    </div>
                )}

                {/* Hover indicator */}
                <div className="absolute right-4 top-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <div className="bg-primary h-2 w-2 animate-pulse rounded-full"></div>
                </div>
            </Link>

            <Dialog
                open={showDeclineDialog}
                onOpenChange={setShowDeclineDialog}
            >
                <DialogContent className="max-w-xl">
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

            <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
                <DialogContent className="max-w-xl">
                    <DialogHeader>
                        <DialogTitle>Cancel Leave Application</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to cancel this approved leave
                            application? This action will also cancel associated
                            time entries.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowCancelDialog(false)}
                        >
                            Keep Leave
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                onCancel(application.id);
                                setShowCancelDialog(false);
                            }}
                        >
                            Cancel Leave
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

type AdminLeaveApplicationsListProps = {
    statusFilter: LeaveApplicationStatusValue | "all";
    leaveTypeFilter: string;
    startDateFrom: Date | undefined;
    startDateTo: Date | undefined;
    sortBy: string;
};

export function AdminLeaveApplicationsList({
    statusFilter,
    leaveTypeFilter,
    startDateFrom,
    startDateTo,
    sortBy,
}: AdminLeaveApplicationsListProps) {
    const [sortField, sortDirection] = sortBy.split("-") as [
        string,
        "asc" | "desc",
    ];

    const {
        data,
        isLoading,
        isError,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useAdminLeaveApplications({
        status: statusFilter === "all" ? undefined : statusFilter,
        year: new Date().getFullYear(),
        leaveType: leaveTypeFilter === "all" ? undefined : leaveTypeFilter,
        startDateFrom: startDateFrom
            ? toUTCDateOnlyISOString(startDateFrom)
            : undefined,
        startDateTo: startDateTo
            ? toUTCDateOnlyISOString(startDateTo)
            : undefined,
        sortBy: sortField,
        sortValue: sortDirection,
    });

    const { ref } = useInfiniteScrollTrigger({ fetchNextPage });

    const [editingApplication, setEditingApplication] =
        useState<LeaveApplication | null>(null);

    const { mutateAsync: approveApplication } = useApproveLeave();
    const { mutateAsync: declineApplication } = useDeclineLeave();
    const { mutateAsync: cancelApplication } = useAdminCancelLeave();
    const { mutateAsync: updateApplication, isPending: isUpdating } =
        useAdminUpdateLeaveApplication();

    // Flatten pages and deduplicate
    const allApplications = data?.pages
        .flatMap(
            (page: { applications: LeaveApplication[] }) => page.applications
        )
        .reduce((unique: LeaveApplication[], application: LeaveApplication) => {
            if (!unique.find((a) => a.id === application.id)) {
                unique.push(application);
            }
            return unique;
        }, []);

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
        <div className="">
            {/* Applications List */}
            {allApplications?.length === 0 ? (
                <div className="py-12 text-center">
                    <p className="text-muted-foreground">
                        No leave applications found.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-5 xl:grid-cols-3 2xl:grid-cols-4">
                    {allApplications?.map((application: LeaveApplication) => (
                        <AdminLeaveApplicationCard
                            key={application.id}
                            application={application}
                            onApprove={handleApprove}
                            onDecline={handleDecline}
                            onEdit={setEditingApplication}
                            onCancel={handleCancel}
                        />
                    ))}

                    {/* Infinite scroll trigger */}
                    {hasNextPage && (
                        <div
                            ref={ref}
                            className="col-span-full flex items-center justify-center py-4"
                        >
                            {isFetchingNextPage && (
                                <IconLoader2 className="h-6 w-6 animate-spin" />
                            )}
                        </div>
                    )}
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
