"use client";

import { useMemo, useState } from "react";
import { useTeamCapacity } from "@/hooks/dashboard/useTeamCapacity";
import type {
    CapacityEntry,
    DepartmentCapacity,
} from "@gloo-work-portal/api-types";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import {
    endOfMonth,
    endOfWeek,
    endOfYear,
    format,
    startOfMonth,
    startOfWeek,
    startOfYear,
} from "date-fns";
import { Users } from "lucide-react";
import { getTabClassName } from "./utils";

type PeriodPreset = "week" | "month" | "year";
type ViewTab = "department" | "individual";

function getPeriodDates(preset: PeriodPreset): {
    startDate: string;
    endDate: string;
} {
    const now = new Date();
    const formatDate = (d: Date) => format(d, "yyyy-MM-dd");

    switch (preset) {
        case "week":
            return {
                startDate: formatDate(startOfWeek(now, { weekStartsOn: 1 })),
                endDate: formatDate(endOfWeek(now, { weekStartsOn: 1 })),
            };
        case "month":
            return {
                startDate: formatDate(startOfMonth(now)),
                endDate: formatDate(endOfMonth(now)),
            };
        case "year":
            return {
                startDate: formatDate(startOfYear(now)),
                endDate: formatDate(endOfYear(now)),
            };
    }
}

function CapacityBar({
    totalHours,
    availableHours,
}: {
    totalHours: number;
    availableHours: number;
}) {
    const percentage =
        availableHours > 0
            ? Math.min(Math.round((totalHours / availableHours) * 100), 100)
            : 0;

    return (
        <div className="flex items-center gap-2">
            <div className="bg-muted h-2.5 flex-1 overflow-hidden rounded-full">
                <div
                    className="bg-primary h-full origin-left rounded-full transition-transform"
                    style={{ transform: `scaleX(${percentage / 100})` }}
                />
            </div>
            <span className="text-muted-foreground w-10 text-right text-xs tabular-nums">
                {percentage}%
            </span>
        </div>
    );
}

function IndividualRow({ entry }: { entry: CapacityEntry }) {
    return (
        <div className="bg-muted/50 flex flex-col gap-2 rounded-lg p-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                        {entry.userName}
                    </span>
                    {entry.departmentName && (
                        <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-xs">
                            {entry.departmentName}
                        </span>
                    )}
                </div>
                <span className="text-muted-foreground text-xs tabular-nums">
                    {entry.totalHours}h / {entry.availableHours}h
                </span>
            </div>
            <CapacityBar
                totalHours={entry.totalHours}
                availableHours={entry.availableHours}
            />
            <div className="text-muted-foreground flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                    <span className="bg-primary inline-block size-2 rounded-full" />
                    Billable: {entry.billableHours}h
                </span>
                <span className="flex items-center gap-1">
                    <span className="bg-muted-foreground inline-block size-2 rounded-full" />
                    Non-billable: {entry.nonBillableHours}h
                </span>
            </div>
        </div>
    );
}

function DepartmentRow({ dept }: { dept: DepartmentCapacity }) {
    return (
        <div className="bg-muted/50 flex flex-col gap-2 rounded-lg p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">
                        {dept.departmentName}
                    </span>
                    <span className="text-muted-foreground text-xs">
                        {dept.members.length} member
                        {dept.members.length !== 1 ? "s" : ""}
                    </span>
                </div>
                <span className="text-muted-foreground text-xs tabular-nums">
                    {dept.totalHours}h / {dept.availableHours}h
                </span>
            </div>
            <CapacityBar
                totalHours={dept.totalHours}
                availableHours={dept.availableHours}
            />
            <div className="text-muted-foreground flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                    <span className="bg-primary inline-block size-2 rounded-full" />
                    Billable: {dept.billableHours}h
                </span>
                <span className="flex items-center gap-1">
                    <span className="bg-muted-foreground inline-block size-2 rounded-full" />
                    Non-billable: {dept.nonBillableHours}h
                </span>
            </div>
        </div>
    );
}

export function TeamCapacity() {
    const [period, setPeriod] = useState<PeriodPreset>("month");
    const [viewTab, setViewTab] = useState<ViewTab>("department");

    const { startDate, endDate } = useMemo(
        () => getPeriodDates(period),
        [period]
    );
    const { data, isLoading } = useTeamCapacity(startDate, endDate);

    const allEntries = useMemo(
        () => [
            ...(data?.departments.flatMap((d) => d.members) ?? []),
            ...(data?.unassigned ?? []),
        ],
        [data]
    );

    if (isLoading) {
        return (
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Users className="size-5" />
                        Team Capacity
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-muted-foreground animate-pulse">
                        Loading...
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="size-5" />
                    Team Capacity
                    <div className="bg-muted ml-auto flex gap-0.5 rounded-lg p-0.5">
                        <button
                            type="button"
                            onClick={() => setPeriod("week")}
                            className={getTabClassName(period === "week")}
                        >
                            This Week
                        </button>
                        <button
                            type="button"
                            onClick={() => setPeriod("month")}
                            className={getTabClassName(period === "month")}
                        >
                            This Month
                        </button>
                        <button
                            type="button"
                            onClick={() => setPeriod("year")}
                            className={getTabClassName(period === "year")}
                        >
                            This Year
                        </button>
                    </div>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <div className="bg-muted flex w-fit rounded-lg p-0.5">
                    <button
                        type="button"
                        onClick={() => setViewTab("department")}
                        className={getTabClassName(viewTab === "department")}
                    >
                        Department
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewTab("individual")}
                        className={getTabClassName(viewTab === "individual")}
                    >
                        Individual
                    </button>
                </div>

                <div className="flex flex-col gap-3">
                    {viewTab === "department" ? (
                        <>
                            {data?.departments.map((dept) => (
                                <DepartmentRow
                                    key={dept.departmentId}
                                    dept={dept}
                                />
                            ))}
                            {data?.unassigned && data.unassigned.length > 0 && (
                                <div className="flex flex-col gap-2">
                                    <span className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                                        Unassigned
                                    </span>
                                    {data.unassigned.map((entry) => (
                                        <IndividualRow
                                            key={entry.userId}
                                            entry={entry}
                                        />
                                    ))}
                                </div>
                            )}
                            {(!data?.departments ||
                                data.departments.length === 0) &&
                                (!data?.unassigned ||
                                    data.unassigned.length === 0) && (
                                    <p className="text-muted-foreground text-sm">
                                        No capacity data available.
                                    </p>
                                )}
                        </>
                    ) : (
                        <>
                            {allEntries.map((entry) => (
                                <IndividualRow
                                    key={entry.userId}
                                    entry={entry}
                                />
                            ))}
                            {allEntries.length === 0 && (
                                <p className="text-muted-foreground text-sm">
                                    No capacity data available.
                                </p>
                            )}
                        </>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
