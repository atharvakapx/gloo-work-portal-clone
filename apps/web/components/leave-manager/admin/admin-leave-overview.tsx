"use client";

import { PaginationControls } from "@/components/ui/PaginationControls";
import {
    useAdminLeaveApplications,
    useCompanyLeaveSummary,
    useUserLeaveBreakdown,
} from "@/hooks/leaves";
import { useSession } from "@/lib/auth";
import {
    LEAVE_APPLICATION_STATUS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@gloo-work-portal/ui/components/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import {
    IconCalendarEvent,
    IconCalendarOff,
    IconCheck,
    IconChevronRight,
    IconClock,
    IconClockPause,
    IconMinus,
    IconSearch,
    IconSettings,
    IconUsers,
    IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

function StatCard({
    title,
    value,
    description,
    icon: Icon,
}: {
    title: string;
    value: string | number;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
}) {
    return (
        <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                <p className="text-muted-foreground text-xs">{description}</p>
            </CardContent>
        </Card>
    );
}

function QuickLinkCard({
    title,
    description,
    icon: Icon,
    href,
}: {
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string; size?: number }>;
    href: string;
}) {
    return (
        <Link href={href}>
            <Card className="hover:border-primary/40 group h-full cursor-pointer transition-all hover:shadow-md">
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                            <Icon className="h-5 w-5" />
                            {title}
                        </span>
                        <IconChevronRight className="text-muted-foreground h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
            </Card>
        </Link>
    );
}

function StatCardSkeleton() {
    return (
        <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
            </CardHeader>
            <CardContent>
                <Skeleton className="mb-2 h-8 w-12" />
                <Skeleton className="h-3 w-32" />
            </CardContent>
        </Card>
    );
}

const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => {
    const year = new Date().getFullYear() - i;
    return { label: String(year), value: String(year) };
});

export function AdminLeaveOverview() {
    const searchParams = useSearchParams();
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const limit = searchParams.get("limit") ?? "20";

    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const { data: session } = useSession();
    const isSuperAdmin = session?.user?.type === USER_TYPES.ADMIN;

    const { data: pendingData, isLoading: isPendingLoading } =
        useAdminLeaveApplications({
            status: LEAVE_APPLICATION_STATUS.PENDING,
            year: selectedYear,
        });

    const { data: companySummary, isLoading: isSummaryLoading } =
        useCompanyLeaveSummary({ year: selectedYear });

    const { data: breakdownData, isLoading: isBreakdownLoading } =
        useUserLeaveBreakdown({
            year: selectedYear,
            page,
            limit: parseInt(limit, 10),
            search: debouncedSearch || undefined,
        });

    const isOverviewLoading = isPendingLoading || isSummaryLoading;

    if (isOverviewLoading) {
        return (
            <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Year Selector + Overview Stats Row */}
            <div>
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">
                        Overview
                    </h2>
                    <Select
                        value={String(selectedYear)}
                        onValueChange={(value) =>
                            setSelectedYear(Number(value))
                        }
                    >
                        <SelectTrigger className="w-[120px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {YEAR_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        title="Pending Approvals"
                        value={pendingData?.pages[0]?.totalItemsCount ?? 0}
                        description="Waiting for review"
                        icon={IconClock}
                    />
                    <StatCard
                        title="Total Used"
                        value={`${companySummary?.totalUsedDays ?? "0"} days`}
                        description={`Approved leaves in ${selectedYear}`}
                        icon={IconCheck}
                    />
                    <StatCard
                        title="Total Pending"
                        value={`${companySummary?.totalPendingDays ?? "0"} days`}
                        description="Awaiting approval"
                        icon={IconClockPause}
                    />
                    <StatCard
                        title="Team Leave Balance"
                        value={`${companySummary?.teamLeaveBalance ?? "0"} days`}
                        description={`Annual leave remaining in ${selectedYear}`}
                        icon={IconMinus}
                    />
                </div>
            </div>

            {/* Quick Links */}
            <div>
                <h2 className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wide">
                    Quick Links
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <QuickLinkCard
                        title="Applications"
                        description="View and manage all leave applications"
                        icon={IconCalendarEvent}
                        href="/dashboard/leave-manager/admin/applications"
                    />
                    {isSuperAdmin && (
                        <>
                            <QuickLinkCard
                                title="Public Holidays"
                                description="Manage public holidays for different regions"
                                icon={IconCalendarOff}
                                href="/dashboard/leave-manager/admin/public-holidays"
                            />
                            <QuickLinkCard
                                title="Block Out Dates"
                                description="Manage dates when leave cannot be taken"
                                icon={IconX}
                                href="/dashboard/leave-manager/admin/block-out-dates"
                            />
                            <QuickLinkCard
                                title="Settings"
                                description="Configure leave settings"
                                icon={IconSettings}
                                href="/dashboard/leave-manager/admin/settings"
                            />
                        </>
                    )}
                </div>
            </div>

            {/* Individual Leave Usage */}
            <div>
                <h2 className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wide">
                    Individual Leave Usage
                </h2>
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2">
                                    <IconUsers className="h-5 w-5" />
                                    Per-User Breakdown
                                </CardTitle>
                                <CardDescription>
                                    Leave usage for {selectedYear}
                                </CardDescription>
                            </div>
                            <div className="relative w-64">
                                <IconSearch className="text-muted-foreground absolute left-2.5 top-2.5 h-4 w-4" />
                                <Input
                                    placeholder="Search by name..."
                                    value={searchInput}
                                    onChange={(e) =>
                                        setSearchInput(e.target.value)
                                    }
                                    className="pl-9"
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {isBreakdownLoading ? (
                            <div className="space-y-2">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Skeleton key={i} className="h-10 w-full" />
                                ))}
                            </div>
                        ) : breakdownData && breakdownData.users.length > 0 ? (
                            <>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead className="text-right">
                                                Booked
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Balance
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Medical
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Others
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Time Off Hours Used
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {breakdownData.users.map((user) => (
                                            <TableRow key={user.userId}>
                                                <TableCell className="font-medium">
                                                    {user.userName || "Unknown"}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {user.annualBooked}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {user.annualBalance}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {user.medicalUsed}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {user.othersUsed}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {user.timeOffHoursUsed}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                                <PaginationControls
                                    data={breakdownData}
                                    limit={limit}
                                />
                            </>
                        ) : (
                            <p className="text-muted-foreground py-8 text-center text-sm">
                                No leave data found
                                {debouncedSearch
                                    ? ` for "${debouncedSearch}"`
                                    : ""}
                                .
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
