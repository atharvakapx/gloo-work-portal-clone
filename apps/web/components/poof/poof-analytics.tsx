"use client";

import { useCampaignsStats } from "@/hooks/campaigns/useCampaignStats";
import type { Filter } from "@gloo-work-portal/api-types";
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
            <span className="text-primary text-3xl font-bold">
                ${formatNumber(value)}
            </span>

            {subTitle && <span className="mt-3 text-sm">{subTitle}</span>}
        </div>
    );
}

type PoofAnalyticsProps = {
    filter?: Filter;
};

export function PoofAnalytics({ filter }: PoofAnalyticsProps) {
    const { data, isLoading, isError } = useCampaignsStats({ filter });

    if (isLoading) return <PageLoading />;
    if (isError) return <PageError />;
    if (!data) return null;

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
            {/* quick stats */}
            <div className="grid grid-cols-3 gap-8">
                <QuickCard
                    label="Total Paid Media Liability"
                    value={data.totalPaidMediaLiability}
                />

                <QuickCard
                    label="Total Paid Media Revenue"
                    value={data.totalPaidMediaRevenue}
                />

                <QuickCard
                    label="Total POOF Value"
                    value={data.totalPoofValue}
                />
            </div>

            {/* status | billingStatus */}
            <div className="grid grid-cols-2 gap-8">
                {/* by status */}
                <div className="bg-accent/60 w-full rounded-lg p-6">
                    <h6 className="text-lg font-semibold">
                        Campaign by Status
                    </h6>

                    {/* values */}
                    <div className="mt-6 flex flex-col gap-5">
                        {Object.entries(data.byStatus).map(
                            ([status, { totalCount, percent }]) => (
                                <div
                                    key={status}
                                    className="flex flex-col gap-2"
                                >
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

                {/* billingStatus */}
                <div className="bg-accent/60 w-full rounded-lg p-6">
                    <h6 className="text-lg font-semibold">
                        Billing Distribution
                    </h6>

                    {/* values */}
                    <div className="mt-6 flex flex-col gap-5">
                        {(() => {
                            const total = Object.values(
                                data.billingStatus
                            ).reduce((sum, v) => sum + Number(v), 0);

                            return Object.entries(data.billingStatus).map(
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
