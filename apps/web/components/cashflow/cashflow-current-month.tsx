import type { CashflowCurrentMonthDetails } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { FaRegFileAlt } from "react-icons/fa";
import { FaArrowTrendDown, FaArrowTrendUp } from "react-icons/fa6";
import { TbCurrencyDollarSingapore } from "react-icons/tb";
import { GlassCard } from "../ui/glass";
import { CashflowCard } from "./cashflow-card";

function getNetCashflowIcon(value: number) {
    const isPositive = value >= 0;

    return (
        <div
            className={cn(
                "rounded-lg p-2",
                isPositive
                    ? "bg-green-500/10 text-green-500"
                    : "bg-red-500/10 text-red-500"
            )}
        >
            {isPositive ? (
                <FaArrowTrendUp className="h-5 w-5" />
            ) : (
                <FaArrowTrendDown className="h-5 w-5" />
            )}
        </div>
    );
}

export function CashflowCurrentMonth({
    data,
}: {
    data: CashflowCurrentMonthDetails;
}) {
    return (
        <GlassCard className="flex flex-col gap-4">
            <h2 className="text-lg font-medium">Monthly Summary</h2>

            <div className="grid grid-cols-3 gap-4">
                <CashflowCard
                    label="Monthly Revenue"
                    value={data.revenue}
                    icon={
                        <div className="rounded-full bg-blue-500/10 p-2 text-xl text-blue-500">
                            <TbCurrencyDollarSingapore />
                        </div>
                    }
                />

                <CashflowCard
                    label="Monthly Total Costs"
                    value={data.totalCosts}
                    icon={
                        <div className="rounded-full bg-gray-500/10 p-2 text-xl text-gray-500">
                            <FaRegFileAlt />
                        </div>
                    }
                />

                <CashflowCard
                    label="Monthly Net Cashflow"
                    value={data.netCashflow}
                    icon={getNetCashflowIcon(data.netCashflow)}
                />
            </div>
        </GlassCard>
    );
}
