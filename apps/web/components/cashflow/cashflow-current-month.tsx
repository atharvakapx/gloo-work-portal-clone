import type { CashflowCurrentMonthDetails } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Briefcase, Receipt } from "lucide-react";
import { FaFileInvoiceDollar, FaRegFileAlt } from "react-icons/fa";
import { FaArrowTrendDown, FaArrowTrendUp } from "react-icons/fa6";
import { GiPayMoney, GiReceiveMoney } from "react-icons/gi";
import { MdAttachMoney, MdCampaign } from "react-icons/md";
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
            {/* Selected Period Overview */}
            <GlassCard className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-semibold">
                        Selected Period: {data.month}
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

            {/* Revenue by Project Type */}
            <GlassCard className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-semibold">
                        Revenue by Project Type
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Breakdown of revenue from project type vs retainer type
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <CashflowCard
                        label="Project Revenue"
                        value={data.projectTypeRevenue ?? 0}
                        icon={
                            <div className="rounded-full bg-indigo-500/10 p-2 text-xl text-indigo-500">
                                <Briefcase className="h-5 w-5" />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Retainer Revenue"
                        value={data.retainerRevenue ?? 0}
                        icon={
                            <div className="rounded-full bg-cyan-500/10 p-2 text-xl text-cyan-500">
                                <Receipt className="h-5 w-5" />
                            </div>
                        }
                    />
                </div>
            </GlassCard>

            {/* Invoice Breakdown */}
            <GlassCard className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-semibold">Invoice Breakdown</h2>
                    <p className="text-muted-foreground text-sm">
                        Project invoices by payment status
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <CashflowCard
                        label="Paid Invoices"
                        value={data.paidInvoices ?? 0}
                        icon={
                            <div className="rounded-full bg-green-500/10 p-2 text-xl text-green-500">
                                <FaFileInvoiceDollar />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Unpaid Invoices"
                        value={data.unpaidInvoices ?? 0}
                        icon={
                            <div className="rounded-full bg-orange-500/10 p-2 text-xl text-orange-500">
                                <FaFileInvoiceDollar />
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
                        label="Fixed Costs"
                        value={data.costs}
                        icon={
                            <div className="rounded-full bg-purple-500/10 p-2 text-xl text-purple-500">
                                <MdAttachMoney />
                            </div>
                        }
                    />

                    <CashflowCard
                        label="Proof Tracker Costs"
                        value={data.proofTrackerCosts}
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
                            • <strong>Revenue:</strong> Sum of campaign revenue
                            (billed amount divided across campaign months) and
                            project revenue (paid invoices by invoice date)
                        </li>
                        <li>
                            • <strong>Project/Retainer Revenue:</strong> Revenue
                            breakdown by project type (project vs retainer)
                        </li>
                        <li>
                            • <strong>Paid/Unpaid Invoices:</strong> Project
                            invoices by payment status with invoice date in
                            selected period
                        </li>
                        <li>
                            • <strong>Expenses:</strong> All expenses with
                            payment date in selected period
                        </li>
                        <li>
                            • <strong>Fixed Costs:</strong> Monthly costs
                            calculated for period duration, annual costs appear
                            if renewal date falls within period
                        </li>
                        <li>
                            • <strong>Proof Tracker Costs:</strong> Campaign
                            cost (billed amount minus profit) divided across
                            duration months within selected period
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
