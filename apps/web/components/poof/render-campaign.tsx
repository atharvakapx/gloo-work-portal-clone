import { useSession } from "@/lib/auth";
import type { Campaign } from "@gloo-work-portal/api-types";
import { POOF_PROFIT_TYPES, USER_TYPES } from "@gloo-work-portal/constants/db";
import type {
    BillingStatusValue,
    CampaignStatusValue,
    PoofProfitTypeValue,
} from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { formatDate } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    Building2,
    CalendarDays,
    DollarSign,
    Download,
    Folder,
    Pencil,
} from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { DeleteCampaign } from "./delete-campaign";
import { UpdateCampaign } from "./update-campaign";

export function RenderCampaign({ campaign }: { campaign: Campaign }) {
    const [openUpdate, setOpenUpdate] = useState(false);
    const { data: session } = useSession();

    const canDelete = session?.user.type === USER_TYPES.ADMIN;

    const getStatusIndicatorColor = (status: CampaignStatusValue) => {
        switch (status) {
            case "active":
                return "bg-primary";
            case "on_hold":
                return "bg-muted-foreground";
            case "ended":
                return "bg-accent";
            case "pending":
                return "bg-muted-foreground";
            default:
                return "bg-muted-foreground";
        }
    };

    const formatPoofProfit = (
        amount: string,
        type: PoofProfitTypeValue,
        billedAmount: string | null
    ) => {
        const amountNum = Number(amount) || 0;
        const billedNum = Number(billedAmount) || 0;

        let dollarAmount: number;
        if (type === POOF_PROFIT_TYPES.PERCENTAGE) {
            // Calculate percentage of billed amount
            dollarAmount = (billedNum * amountNum) / 100;
        } else {
            // Fixed amount, use directly
            dollarAmount = amountNum;
        }

        return `$${dollarAmount.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const getBillingStatusClasses = (status: BillingStatusValue) => {
        switch (status) {
            case "unbilled":
                return "bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30 dark:border-red-500/20";
            case "invoiced":
                return "bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/30 dark:border-orange-500/20";
            case "paid":
                return "bg-green-500/20 text-green-600 dark:text-green-400 border border-green-500/30 dark:border-green-500/20";
            default:
                return "bg-muted/20 text-muted-foreground border border-border";
        }
    };

    return (
        <>
            <div className="bg-card border-border flex rounded-xl border shadow-md transition-all duration-200 ease-in-out hover:shadow-lg">
                {/* Status Indicator Bar */}
                <div
                    className={`w-2 rounded-l-xl ${getStatusIndicatorColor(
                        campaign.status
                    )}`}
                ></div>

                <div className="flex-1 p-6">
                    {/* Header */}
                    <div className="mb-4 flex items-start justify-between">
                        <div className="flex items-center gap-4">
                            <Link
                                href={`/dashboard/poof/${campaign.id}`}
                                className="text-foreground truncate text-xl font-bold hover:underline"
                            >
                                {campaign.project.title}
                            </Link>
                            <span
                                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${
                                    campaign.status === "active"
                                        ? "bg-primary/20 text-primary"
                                        : campaign.status === "ended"
                                          ? "bg-accent/20 text-accent-foreground"
                                          : "bg-muted/20 text-muted-foreground"
                                }`}
                            >
                                {Capitalize(campaign.status)}
                            </span>
                            <span
                                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${getBillingStatusClasses(
                                    campaign.billingStatus
                                )}`}
                            >
                                {Capitalize(campaign.billingStatus)}
                            </span>
                        </div>
                        {/* <button
                            type="button"
                            className="text-muted-foreground hover:text-foreground hover:bg-muted flex-shrink-0 rounded-full p-2 transition-colors duration-200"
                            aria-label="Edit campaign"
                        >
                            <Pencil size={16} />
                        </button> */}

                        <div className="flex items-center gap-1">
                            {/* Edit Button */}
                            <Button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenUpdate(true);
                                }}
                                variant="ghost"
                                type="button"
                            >
                                <Pencil size={16} />
                            </Button>
                            {canDelete && <DeleteCampaign id={campaign.id} />}
                        </div>
                    </div>

                    {/* Content Grid */}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        <InfoCard
                            title="Client & Project"
                            items={[
                                {
                                    label: "Client",
                                    value: campaign.client.name ?? "Unknown",
                                    icon: <Building2 size={16} />,
                                },
                                {
                                    label: "Project",
                                    value: campaign.project.title,
                                    icon: <Folder size={16} />,
                                },
                            ]}
                        />
                        <InfoCard
                            title="Campaign Period"
                            items={[
                                {
                                    label: "Start Date",
                                    value: formatDate(campaign.startDate),
                                    icon: <CalendarDays size={16} />,
                                },
                                {
                                    label: "End Date",
                                    value: formatDate(campaign.endDate),
                                    icon: <CalendarDays size={16} />,
                                },
                            ]}
                        />
                        <InfoCard
                            title="Financials"
                            items={[
                                {
                                    label: "Spent",
                                    value: `$${campaign.spentAmount}`,
                                    icon: <DollarSign size={16} />,
                                },
                                {
                                    label: "Billed",
                                    value: campaign.billedAmount
                                        ? `$${campaign.billedAmount}`
                                        : "N/A",
                                    icon: <DollarSign size={16} />,
                                },
                            ]}
                        />
                        <div className="bg-muted flex flex-col items-center justify-center rounded-xl p-4 text-center md:col-span-2 lg:col-span-3">
                            <p className="text-muted-foreground text-sm uppercase">
                                POOF Target
                            </p>
                            <div className="text-foreground mt-1 text-3xl font-bold">
                                {formatPoofProfit(
                                    campaign.poofProfitAmount,
                                    campaign.poofProfitType,
                                    campaign.billedAmount
                                )}
                            </div>
                        </div>
                    </div>

                    {campaign?.file?.url && (
                        <div className="mt-4">
                            <a
                                href={campaign.file.url}
                                download
                                className="bg-accent text-accent-foreground hover:bg-accent/80 flex items-center justify-center gap-2 rounded-lg p-3 font-semibold transition-colors"
                            >
                                <Download size={16} />
                                <span>Download Campaign File</span>
                            </a>
                        </div>
                    )}
                </div>
            </div>

            {openUpdate && (
                <UpdateCampaign
                    open={openUpdate}
                    defaultData={campaign}
                    setOpen={(v) => setOpenUpdate(v)}
                />
            )}
        </>
    );
}

function InfoCard({
    title,
    items,
}: {
    title: string;
    items: { label: string; value: string; icon: React.ReactNode }[];
}) {
    return (
        <div className="bg-muted rounded-xl p-4">
            <h4 className="text-foreground mb-2 text-sm font-semibold">
                {title}
            </h4>
            <div className="space-y-2">
                {items.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                        {item.icon}
                        <span className="text-muted-foreground text-sm font-medium">
                            {item.label}:{" "}
                            <span className="text-foreground font-semibold">
                                {item.value}
                            </span>
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
