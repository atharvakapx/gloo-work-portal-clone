"use client";

import { useLeadsAnalytics } from "@/hooks/leads/useLeadsAnalytics";
import type { Filter } from "@gloo-work-portal/types/api";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";

function QuickCard({
    label,
    value,
    subTitle,
}: {
    label: string;
    value: string;
    subTitle?: string;
}) {
    return (
        <div className="bg-accent/60 flex w-full flex-col gap-3 rounded-lg p-8 shadow-xl">
            <span className="text-sm font-medium">{label}</span>
            <span className="text-primary text-3xl font-bold">{value}</span>

            {subTitle && <span className="mt-3 text-sm">{subTitle}</span>}
        </div>
    );
}

type LeadsAnalyticsProps = {
    filter?: Filter;
};

export function LeadsAnalytics({ filter }: LeadsAnalyticsProps) {
    const { data, isLoading, isError } = useLeadsAnalytics({ filter });

    if (isLoading) return <PageLoading />;
    if (isError) return <PageError />;
    if (!data) return null;

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
            {/* quick stats */}
            <div className="grid grid-cols-3 gap-8">
                <QuickCard
                    label="Average Close Rate (Days)"
                    value={formatNumber(data.avgCloseRate, false)}
                />

                <QuickCard
                    label="Total Project Income Pipeline"
                    value={`S$ ${formatNumber(data.totalProjectIncome)}`}
                />

                <QuickCard
                    label="Total Retainer Income Pipeline"
                    value={`S$ ${formatNumber(data.totalRetainerIncome)}`}
                />
            </div>

            {/* by status */}
            <div className="bg-accent/60 w-full rounded-lg p-6">
                <h6 className="text-lg font-semibold">
                    Lead Distribution by Status
                </h6>

                {/* values */}
                <div className="mt-6 flex flex-col gap-5">
                    {Object.entries(data.byStatus).map(
                        ([status, { totalCount, percent }]) => (
                            <div key={status} className="flex flex-col gap-2">
                                {/* Header row */}
                                <div className="flex items-center justify-between text-sm">
                                    <span className="capitalize">
                                        {Capitalize(status)}
                                    </span>

                                    <div className="flex items-center gap-2 font-medium">
                                        <span className="text-muted-foreground font-semibold">
                                            {totalCount}
                                        </span>
                                        <span className="text-muted-foreground">
                                            ({percent}%)
                                        </span>
                                    </div>
                                </div>

                                {/* Progress bar */}
                                <div className="bg-accent/70 h-2 w-full overflow-hidden rounded-full">
                                    <div
                                        className="bg-primary h-full rounded-full transition-all duration-300"
                                        style={{
                                            width: `${parseFloat(percent)}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        )
                    )}
                </div>
            </div>

            {/* classification | type */}
            <div className="grid grid-cols-2 gap-8">
                {/* by classification */}
                <div className="bg-accent/60 w-full rounded-lg p-6">
                    <h6 className="text-lg font-semibold">
                        Classification Breakdown
                    </h6>

                    {/* values */}
                    <div className="mt-6 flex flex-col gap-5">
                        {Object.entries(data.classification).map(
                            ([classification, count]) => {
                                const total = Object.values(
                                    data.classification
                                ).reduce((sum, c) => sum + Number(c), 0);

                                const percent = total
                                    ? ((Number(count) / total) * 100).toFixed(2)
                                    : "0.00";

                                return (
                                    <div
                                        key={classification}
                                        className="flex flex-col gap-2"
                                    >
                                        {/* Header row */}
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="capitalize">
                                                {classification}
                                            </span>

                                            <div className="flex items-center gap-2 font-medium">
                                                <span className="text-muted-foreground font-semibold">
                                                    {count}
                                                </span>

                                                <span className="text-muted-foreground">
                                                    ({percent}%)
                                                </span>
                                            </div>
                                        </div>

                                        {/* Progress bar */}
                                        <div className="bg-accent/70 h-1.5 w-full overflow-hidden rounded-full">
                                            <div
                                                className="bg-primary h-full rounded-full transition-all duration-300"
                                                style={{
                                                    width: `${parseFloat(percent)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        )}
                    </div>
                </div>

                {/* by type */}
                <div className="bg-accent/60 w-full rounded-lg p-6">
                    <h6 className="text-lg font-semibold">Type Distribution</h6>

                    {/* values */}
                    <div className="mt-6 flex flex-col gap-5">
                        {(() => {
                            const total = Object.values(data.types).reduce(
                                (sum, v) => sum + Number(v),
                                0
                            );

                            return Object.entries(data.types).map(
                                ([type, amount]) => {
                                    const percent = total
                                        ? (
                                              (Number(amount) / total) *
                                              100
                                          ).toFixed(2)
                                        : "0.00";

                                    return (
                                        <div
                                            key={type}
                                            className="flex flex-col gap-2"
                                        >
                                            {/* Header row */}
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="capitalize">
                                                    {Capitalize(type)}
                                                </span>

                                                <div className="flex items-center gap-2 font-medium">
                                                    <span className="text-muted-foreground font-semibold">
                                                        ${formatNumber(amount)}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        ({percent}%)
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Progress bar */}
                                            <div className="bg-accent/70 h-1.5 w-full overflow-hidden rounded-full">
                                                <div
                                                    className="bg-primary h-full rounded-full transition-all duration-300"
                                                    style={{
                                                        width: `${parseFloat(percent)}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                }
                            );
                        })()}
                    </div>
                </div>
            </div>
        </div>
    );
}
