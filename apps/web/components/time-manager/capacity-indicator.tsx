"use client";

import { useUserTimeEntries } from "@/hooks/users/useUserTimeEntries";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDateOnly } from "@gloo-work-portal/utils/date";
import { Clock } from "lucide-react";
import { useMemo } from "react";

const WORKDAY_HOURS = 8;

type CapacityIndicatorProps = {
    userId: string;
    date?: Date;
};

export function CapacityIndicator({
    userId,
    date = new Date(),
}: CapacityIndicatorProps) {
    const { data, isLoading } = useUserTimeEntries({ userId });

    const { allocatedHours, remainingHours, utilizationPercentage } =
        useMemo(() => {
            if (!data?.entries) {
                return {
                    allocatedHours: 0,
                    remainingHours: WORKDAY_HOURS,
                    utilizationPercentage: 0,
                };
            }

            const dateStr = formatDateOnly(date);

            // Sum up duration for entries on the given date
            const todayEntries = data.entries.filter((entry) => {
                const entryDate = entry.date?.split("T")[0];
                return entryDate === dateStr;
            });

            const allocated = todayEntries.reduce((sum, entry) => {
                return sum + (parseFloat(entry.durationInHours) || 0);
            }, 0);

            const remaining = Math.max(0, WORKDAY_HOURS - allocated);
            const percentage = Math.min(100, (allocated / WORKDAY_HOURS) * 100);

            return {
                allocatedHours: allocated,
                remainingHours: remaining,
                utilizationPercentage: percentage,
            };
        }, [data?.entries, date]);

    if (isLoading) {
        return (
            <div className="bg-card/50 border-border flex items-center gap-2 rounded-lg border px-3 py-2">
                <Clock className="text-muted-foreground size-4" />
                <span className="text-muted-foreground text-sm">
                    Loading...
                </span>
            </div>
        );
    }

    const isOverCapacity = allocatedHours > WORKDAY_HOURS;
    const isNearCapacity =
        utilizationPercentage >= 80 && utilizationPercentage < 100;

    return (
        <div
            className={cn(
                "bg-card/50 border-border flex items-center gap-3 rounded-lg border px-4 py-2",
                isOverCapacity && "border-red-500/50 bg-red-500/10",
                isNearCapacity &&
                    !isOverCapacity &&
                    "border-yellow-500/50 bg-yellow-500/10"
            )}
        >
            <Clock
                className={cn(
                    "size-4",
                    isOverCapacity
                        ? "text-red-500"
                        : isNearCapacity
                          ? "text-yellow-500"
                          : "text-muted-foreground"
                )}
            />

            <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-sm">
                    Today&apos;s Capacity:
                </span>
                <span
                    className={cn(
                        "text-sm font-semibold",
                        isOverCapacity
                            ? "text-red-500"
                            : isNearCapacity
                              ? "text-yellow-500"
                              : "text-foreground"
                    )}
                >
                    {remainingHours.toFixed(1)}hr
                </span>
                <span className="text-muted-foreground text-xs">
                    remaining ({allocatedHours.toFixed(1)}/{WORKDAY_HOURS}hr
                    used)
                </span>
            </div>

            {/* Progress bar */}
            <div className="bg-muted h-2 w-24 overflow-hidden rounded-full">
                <div
                    className={cn(
                        "h-full transition-all",
                        isOverCapacity
                            ? "bg-red-500"
                            : isNearCapacity
                              ? "bg-yellow-500"
                              : "bg-primary"
                    )}
                    style={{
                        width: `${Math.min(100, utilizationPercentage)}%`,
                    }}
                />
            </div>
        </div>
    );
}
