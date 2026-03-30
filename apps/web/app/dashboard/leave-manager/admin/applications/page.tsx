"use client";

import { AdminLeaveApplicationsList } from "@/components/leave-manager/admin/admin-leave-applications-list";
import {
    LEAVE_APPLICATION_STATUS,
    LEAVE_TYPES,
} from "@gloo-work-portal/constants/db";
import type { LeaveApplicationStatusValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

const LEAVE_TYPE_OPTIONS = [
    { value: "all", label: "All Types" },
    { value: LEAVE_TYPES.ANNUAL, label: "Annual Leave" },
    { value: LEAVE_TYPES.MEDICAL, label: "Medical Leave" },
    { value: LEAVE_TYPES.CHILDCARE, label: "Childcare Leave" },
    { value: LEAVE_TYPES.COMPASSIONATE, label: "Compassionate Leave" },
    { value: LEAVE_TYPES.NATIONAL_SERVICE, label: "National Service" },
    { value: LEAVE_TYPES.NO_PAY, label: "No Pay Leave" },
    { value: LEAVE_TYPES.TIME_OFF, label: "Time Off" },
    { value: LEAVE_TYPES.OFF_IN_LIEU, label: "Off-in-Lieu" },
    { value: LEAVE_TYPES.OTHERS, label: "Others" },
];

export default function AdminLeaveApplicationsPage() {
    const [statusFilter, setStatusFilter] = useState<
        LeaveApplicationStatusValue | "all"
    >("pending");
    const [leaveTypeFilter, setLeaveTypeFilter] = useState<string>("all");
    const [startDateFrom, setStartDateFrom] = useState<Date | undefined>(
        undefined
    );
    const [startDateTo, setStartDateTo] = useState<Date | undefined>(undefined);
    const [sortBy, setSortBy] = useState<string>("createdAt-desc");

    const hasActiveFilters =
        statusFilter !== "all" ||
        leaveTypeFilter !== "all" ||
        startDateFrom ||
        startDateTo;

    const clearFilters = () => {
        setStatusFilter("all");
        setLeaveTypeFilter("all");
        setStartDateFrom(undefined);
        setStartDateTo(undefined);
    };

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title and Back Button */}
                <div className="flex w-full items-center justify-between p-8 pb-4">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href="/dashboard/leave-manager/admin">
                                <IconArrowLeft className="h-4 w-4" />
                            </Link>
                        </Button>
                        <h1 className="text-4xl font-semibold">
                            All Applications
                        </h1>
                    </div>
                </div>

                {/* Filters and Sorting */}
                <div className="px-8 pb-4">
                    <div className="flex flex-wrap items-end gap-4">
                        {/* Status Filter */}
                        <div className="space-y-2">
                            <Label className="text-muted-foreground text-xs">
                                Status
                            </Label>
                            <Select
                                value={statusFilter}
                                onValueChange={(value) =>
                                    setStatusFilter(
                                        value as
                                            | LeaveApplicationStatusValue
                                            | "all"
                                    )
                                }
                            >
                                <SelectTrigger className="w-[140px]">
                                    <SelectValue placeholder="All Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Status
                                    </SelectItem>
                                    <SelectItem
                                        value={LEAVE_APPLICATION_STATUS.PENDING}
                                    >
                                        Pending
                                    </SelectItem>
                                    <SelectItem
                                        value={
                                            LEAVE_APPLICATION_STATUS.APPROVED
                                        }
                                    >
                                        Approved
                                    </SelectItem>
                                    <SelectItem
                                        value={
                                            LEAVE_APPLICATION_STATUS.DECLINED
                                        }
                                    >
                                        Declined
                                    </SelectItem>
                                    <SelectItem
                                        value={
                                            LEAVE_APPLICATION_STATUS.CANCELLED
                                        }
                                    >
                                        Cancelled
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Leave Type Filter */}
                        <div className="space-y-2">
                            <Label className="text-muted-foreground text-xs">
                                Leave Type
                            </Label>
                            <Select
                                value={leaveTypeFilter}
                                onValueChange={setLeaveTypeFilter}
                            >
                                <SelectTrigger className="w-[160px]">
                                    <SelectValue placeholder="All Types" />
                                </SelectTrigger>
                                <SelectContent>
                                    {LEAVE_TYPE_OPTIONS.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Date From Filter */}
                        <div className="space-y-2">
                            <Label className="text-muted-foreground text-xs">
                                From Date
                            </Label>
                            <DatePicker
                                selected={startDateFrom}
                                onSelect={setStartDateFrom}
                            />
                        </div>

                        {/* Date To Filter */}
                        <div className="space-y-2">
                            <Label className="text-muted-foreground text-xs">
                                To Date
                            </Label>
                            <DatePicker
                                selected={startDateTo}
                                onSelect={setStartDateTo}
                            />
                        </div>

                        {/* Sort */}
                        <div className="space-y-2">
                            <Label className="text-muted-foreground text-xs">
                                Sort by
                            </Label>
                            <Select value={sortBy} onValueChange={setSortBy}>
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Sort by" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="createdAt-desc">
                                        Newest First
                                    </SelectItem>
                                    <SelectItem value="createdAt-asc">
                                        Oldest First
                                    </SelectItem>
                                    <SelectItem value="startDate-asc">
                                        Start Date (Earliest)
                                    </SelectItem>
                                    <SelectItem value="startDate-desc">
                                        Start Date (Latest)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Clear Filters */}
                        {hasActiveFilters && (
                            <div className="space-y-2">
                                <Label className="text-muted-foreground text-xs opacity-0">
                                    Clear
                                </Label>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={clearFilters}
                                >
                                    Clear Filters
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="p-8">
                <AdminLeaveApplicationsList
                    statusFilter={statusFilter}
                    leaveTypeFilter={leaveTypeFilter}
                    startDateFrom={startDateFrom}
                    startDateTo={startDateTo}
                    sortBy={sortBy}
                />
            </div>
        </>
    );
}
