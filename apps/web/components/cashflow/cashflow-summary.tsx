import type { CashflowPeriodSummary } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { FaArrowTrendDown, FaArrowTrendUp } from "react-icons/fa6";
import { GlassCard } from "../ui/glass";
import { CashflowCard } from "./cashflow-card";

export function CashflowSummary({ data }: { data: CashflowPeriodSummary }) {
    function getIcon(value: number) {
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

    return (
        <GlassCard className="flex flex-col gap-4">
            <h2 className="text-lg font-medium">Summary</h2>

            <div className="grid grid-cols-4 gap-4">
                <CashflowCard
                    label="Current Month"
                    value={data.next1Month}
                    icon={getIcon(data.next1Month)}
                />

                <CashflowCard
                    label="Next 3 Months"
                    value={data.next3Months}
                    icon={getIcon(data.next3Months)}
                />

                <CashflowCard
                    label="Next 6 Months"
                    value={data.next6Months}
                    icon={getIcon(data.next6Months)}
                />

                <CashflowCard
                    label="Next 12 Months"
                    value={data.next12Months}
                    icon={getIcon(data.next12Months)}
                />
            </div>
        </GlassCard>
    );
}
