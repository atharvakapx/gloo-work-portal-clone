import type { CashflowCurrentMonthDetails } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { FaRegFileAlt } from "react-icons/fa";
import { FaArrowTrendDown, FaArrowTrendUp } from "react-icons/fa6";
import { GiPayMoney, GiReceiveMoney } from "react-icons/gi";
import { MdAttachMoney, MdCampaign, MdFolder } from "react-icons/md";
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
        <div className="flex flex-col gap-6">
            {/* Current Month Overview */}
            <GlassCard className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-semibold">
                        Current Month: {data.month}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Overview of revenue, costs, and net cashflow
                    </p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <CashflowCard
                        label="Revenue"
                        value={data.revenue}
                        icon={
                            <div className="rounded-full bg-blue-500/10 p-2 text-xl text-blue-500">
                                <TbCurrencyDollarSingapore />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Total Costs"
                        value={data.totalCosts}
                        icon={
                            <div className="rounded-full bg-orange-500/10 p-2 text-xl text-orange-500">
                                <FaRegFileAlt />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Net Cashflow"
                        value={data.netCashflow}
                        icon={getNetCashflowIcon(data.netCashflow)}
                    />
                </div>
            </GlassCard>

            {/* Revenue Breakdown */}
            <GlassCard className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-semibold">Revenue Breakdown</h2>
                    <p className="text-muted-foreground text-sm">
                        Detailed view of where revenue is coming from
                    </p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <CashflowCard
                        label="Campaign Revenue"
                        value={data.campaignRevenue ?? 0}
                        icon={
                            <div className="rounded-full bg-yellow-500/10 p-2 text-xl text-yellow-500">
                                <MdCampaign />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Project Revenue"
                        value={data.projectRevenue ?? 0}
                        icon={
                            <div className="rounded-full bg-green-500/10 p-2 text-xl text-green-500">
                                <MdFolder />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Total Revenue"
                        value={data.revenue ?? 0}
                        icon={
                            <div className="rounded-full bg-blue-500/10 p-2 text-xl text-blue-500">
                                <TbCurrencyDollarSingapore />
                            </div>
                        }
                    />
                </div>
            </GlassCard>

            {/* Detailed Breakdown */}
            <GlassCard className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-semibold">Cost Breakdown</h2>
                    <p className="text-muted-foreground text-sm">
                        Detailed view of where costs are coming from
                    </p>
                </div>

                <div className="grid grid-cols-4 gap-4">
                    <CashflowCard
                        label="Expenses"
                        value={data.expenses}
                        icon={
                            <div className="rounded-full bg-red-500/10 p-2 text-xl text-red-500">
                                <GiPayMoney />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Costs (Monthly)"
                        value={data.costs}
                        icon={
                            <div className="rounded-full bg-purple-500/10 p-2 text-xl text-purple-500">
                                <MdAttachMoney />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Campaign Spend"
                        value={data.campaignSpend}
                        icon={
                            <div className="rounded-full bg-yellow-500/10 p-2 text-xl text-yellow-500">
                                <MdCampaign />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Total (Sum)"
                        value={data.totalCosts}
                        icon={
                            <div className="rounded-full bg-gray-500/10 p-2 text-xl text-gray-500">
                                <GiReceiveMoney />
                            </div>
                        }
                    />
                </div>

                {/* Explanation */}
                <div className="border-border/50 bg-muted/30 mt-2 rounded-lg border p-4">
                    <h3 className="mb-2 text-sm font-semibold">
                        How is this calculated?
                    </h3>
                    <ul className="text-muted-foreground space-y-1 text-xs">
                        <li>
                            • <strong>Campaign Revenue:</strong> Total billed
                            amount from paid campaigns with end date in this
                            month
                        </li>
                        <li>
                            • <strong>Project Revenue:</strong> Total revenue
                            from projects with start date in this month
                        </li>
                        <li>
                            • <strong>Total Revenue:</strong> Sum of campaign
                            revenue and project revenue
                        </li>
                        <li>
                            • <strong>Expenses:</strong> Total amount from
                            expense manager marked as paid in this month
                        </li>
                        <li>
                            • <strong>Costs:</strong> Monthly converted costs
                            from cost table with renewal date in this month
                        </li>
                        <li>
                            • <strong>Campaign Spend:</strong> Total spend from
                            paid campaigns
                        </li>
                        <li>
                            • <strong>Net Cashflow:</strong> Revenue - Total
                            Costs
                        </li>
                    </ul>
                </div>
            </GlassCard>
        </div>
    );
}
