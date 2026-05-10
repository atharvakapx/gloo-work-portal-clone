"use client";

import { DateRangeFilter } from "@/components/shared/date-range-filter";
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
import { useMemo, useState } from "react";
import { getTabClassName } from "./utils";

type PeriodPreset = "today" | "week" | "month" | "year";
type ViewTab = "department" | "individual";

function getPeriodDates(preset: PeriodPreset): {
    startDate: string;
    endDate: string;
} {
    // Get current date string in SGT (UTC+8) — used directly as the
    // start date so it is timezone-correct regardless of the browser's
    // local timezone.  date-fns helpers still need a Date object for
    // endOf* calculations; constructing via "YYYY-MM-DD" (no time part)
    // gives midnight local time, which is fine because we only extract
    // the date portion back via `format`.
    const todayStr = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Singapore",
    });
    const today = new Date(todayStr + "T12:00:00+08:00"); // explicit SGT offset
    const formatDate = (d: Date) => format(d, "yyyy-MM-dd");

    switch (preset) {
        case "today":
            return { startDate: todayStr, endDate: todayStr };
        case "week":
            // Full current calendar week (Mon–Sun)
            return {
                startDate: formatDate(startOfWeek(today, { weekStartsOn: 1 })),
                endDate: formatDate(endOfWeek(today, { weekStartsOn: 1 })),
            };
        case "month":
            // Full current calendar month
            return {
                startDate: formatDate(startOfMonth(today)),
                endDate: formatDate(endOfMonth(today)),
            };
        case "year":
            // Full current calendar year
            return {
                startDate: formatDate(startOfYear(today)),
                endDate: formatDate(endOfYear(today)),
            };
    }
}

function CapacityBar({
    totalHours,
    availableHours,
    billableHours,
    nonBillableHours,
    unassignedHours = 0,
}: {
    totalHours: number;
    availableHours: number;
    billableHours: number;
    nonBillableHours: number;
    unassignedHours?: number;
}) {
    const percentage =
        availableHours > 0
            ? Math.round((totalHours / availableHours) * 100)
            : 0;
    const billablePercent =
        availableHours > 0
            ? Math.min((billableHours / availableHours) * 100, 100)
            : 0;
    const nonBillablePercent =
        availableHours > 0
            ? Math.min(
                  (nonBillableHours / availableHours) * 100,
                  100 - billablePercent
              )
            : 0;
    const unassignedPercent =
        availableHours > 0
            ? Math.min(
                  (unassignedHours / availableHours) * 100,
                  100 - billablePercent - nonBillablePercent
              )
            : 0;

    const hasBillable = billablePercent > 0;
    const hasNonBillable = nonBillablePercent > 0;
    const hasUnassigned = unassignedPercent > 0;

    const billableIsLast = hasBillable && !hasNonBillable && !hasUnassigned;
    const nonBillableIsFirst = !hasBillable;
    const nonBillableIsLast = hasNonBillable && !hasUnassigned;
    const unassignedIsFirst = !hasBillable && !hasNonBillable;

    return (
        <div className="flex items-center gap-2">
            <div className="bg-muted flex h-2.5 flex-1 overflow-hidden rounded-full">
                {hasBillable && (
                    <div
                        className={`bg-primary h-full transition-all ${
                            billableIsLast ? "rounded-full" : "rounded-l-full"
                        }`}
                        style={{ width: `${billablePercent}%` }}
                    />
                )}
                {hasNonBillable && (
                    <div
                        className={`bg-primary/40 h-full transition-all ${
                            nonBillableIsFirst && nonBillableIsLast
                                ? "rounded-full"
                                : nonBillableIsFirst
                                  ? "rounded-l-full"
                                  : nonBillableIsLast
                                    ? "rounded-r-full"
                                    : ""
                        }`}
                        style={{ width: `${nonBillablePercent}%` }}
                    />
                )}
                {hasUnassigned && (
                    <div
                        className={`h-full bg-amber-400 transition-all ${
                            unassignedIsFirst
                                ? "rounded-full"
                                : "rounded-r-full"
                        }`}
                        style={{ width: `${unassignedPercent}%` }}
                    />
                )}
            </div>
            <span
                className={`w-12 text-right text-xs tabular-nums ${percentage > 100 ? "text-destructive font-medium" : "text-muted-foreground"}`}
            >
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
                billableHours={entry.billableHours}
                nonBillableHours={entry.nonBillableHours}
            />
            <div className="text-muted-foreground flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                    <span className="bg-primary inline-block size-2 rounded-full" />
                    Billable: {entry.billableHours}h
                </span>
                <span className="flex items-center gap-1">
                    <span className="bg-primary/40 inline-block size-2 rounded-full" />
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
                        {dept.memberCount} member
                        {dept.memberCount !== 1 ? "s" : ""}
                    </span>
                </div>
                <span className="text-muted-foreground text-xs tabular-nums">
                    {dept.totalHours}h / {dept.availableHours}h
                </span>
            </div>
            <CapacityBar
                totalHours={dept.totalHours}
                availableHours={dept.availableHours}
                billableHours={dept.billableHours}
                nonBillableHours={dept.nonBillableHours}
                unassignedHours={dept.unassignedHours}
            />
            <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                    <span className="bg-primary inline-block size-2 rounded-full" />
                    Billable: {dept.billableHours}h
                </span>
                <span className="flex items-center gap-1">
                    <span className="bg-primary/40 inline-block size-2 rounded-full" />
                    Non-billable: {dept.nonBillableHours}h
                </span>
                <span className="flex items-center gap-1">
                    <span className="inline-block size-2 rounded-full bg-amber-400" />
                    Unassigned: {dept.unassignedHours}h
                </span>
            </div>
        </div>
    );
}

export function TeamCapacity({
    showIndividual = true,
}: {
    showIndividual?: boolean;
}) {
    const [period, setPeriod] = useState<PeriodPreset | null>("month");
    const [viewTab, setViewTab] = useState<ViewTab>("department");
    const [customRange, setCustomRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({ from: undefined, to: undefined });

    function handlePresetClick(preset: PeriodPreset) {
        setPeriod(preset);
        setCustomRange({ from: undefined, to: undefined });
    }

    function handleCustomRangeChange(range: {
        from: Date | undefined;
        to: Date | undefined;
    }) {
        setCustomRange(range);
        if (range.from && range.to) {
            setPeriod(null);
        }
    }

    const { startDate, endDate } = useMemo(() => {
        if (period === null && customRange.from && customRange.to) {
            return {
                startDate: format(customRange.from, "yyyy-MM-dd"),
                endDate: format(customRange.to, "yyyy-MM-dd"),
            };
        }
        return getPeriodDates(period ?? "month");
    }, [period, customRange]);
    const periodParam = period ?? "custom";
    const { data, isLoading } = useTeamCapacity(
        startDate,
        endDate,
        periodParam
    );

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
                    <div className="ml-auto flex items-center gap-2">
                        <div className="bg-muted flex gap-0.5 rounded-lg p-0.5">
                            <button
                                type="button"
                                onClick={() => handlePresetClick("today")}
                                className={getTabClassName(period === "today")}
                            >
                                Today
                            </button>
                            <button
                                type="button"
                                onClick={() => handlePresetClick("week")}
                                className={getTabClassName(period === "week")}
                            >
                                This Week
                            </button>
                            <button
                                type="button"
                                onClick={() => handlePresetClick("month")}
                                className={getTabClassName(period === "month")}
                            >
                                This Month
                            </button>
                            <button
                                type="button"
                                onClick={() => handlePresetClick("year")}
                                className={getTabClassName(period === "year")}
                            >
                                This Year
                            </button>
                        </div>
                        <DateRangeFilter
                            value={customRange}
                            onChange={handleCustomRangeChange}
                            placeholder="Custom range"
                        />
                    </div>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {showIndividual && (
                    <div className="bg-muted flex w-fit rounded-lg p-0.5">
                        <button
                            type="button"
                            onClick={() => setViewTab("department")}
                            className={getTabClassName(
                                viewTab === "department"
                            )}
                        >
                            Department
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewTab("individual")}
                            className={getTabClassName(
                                viewTab === "individual"
                            )}
                        >
                            Individual
                        </button>
                    </div>
                )}

                <div className="flex flex-col gap-3">
                    {!showIndividual || viewTab === "department" ? (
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
