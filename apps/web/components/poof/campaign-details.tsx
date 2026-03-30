"use client";

import { GlassCard } from "@/components/ui/glass";
import { useCampaign } from "@/hooks/campaigns/useCampaign";
import { useFileDownloader } from "@/hooks/useFileDownloader";
import { useSession } from "@/lib/auth";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import type {
    BillingStatusValue,
    CampaignStatusValue,
} from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    CalendarDays,
    DollarSign,
    Download,
    ExternalLink,
    Folder,
    Pencil,
    User,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type React from "react";
import { useState } from "react";
import { FaArrowLeftLong } from "react-icons/fa6";
import { CampaignLogs } from "./campaign-logs";
import { DeleteCampaign } from "./delete-campaign";
import { UpdateCampaign } from "./update-campaign";

export function CampaignDetails() {
    const params = useParams();
    const campaignId = params.campaignId as string;
    const [openUpdate, setOpenUpdate] = useState(false);
    const { downloadFile } = useFileDownloader();
    const { data: session } = useSession();

    const canDelete = session?.user.type === USER_TYPES.ADMIN;

    const { data, isLoading, isError } = useCampaign(campaignId);

    if (isLoading) return <PageLoading />;

    if (isError) return <PageError />;

    if (!data) return null;

    const getStatusClasses = (status: CampaignStatusValue) => {
        switch (status) {
            case "active":
                return "bg-primary/20 text-primary border border-primary/40";
            case "ended":
                return "bg-accent/20 text-accent-foreground border border-accent/40";
            case "on_hold":
                return "bg-muted/20 text-muted-foreground border border-muted/40";
            case "pending":
                return "bg-muted/20 text-muted-foreground border border-muted/40";
            default:
                return "bg-muted/20 text-muted-foreground border border-muted/40";
        }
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
                return "bg-muted/20 text-muted-foreground border border-muted/40";
        }
    };

    const formatPoofProfit = (
        amount: string,
        type: typeof data.poofProfitType
    ) => {
        return type === "percentage" ? `${amount}%` : `$${amount}`;
    };

    const calculateOwedAmount = () => {
        const billed = Number(data.billedAmount) || 0;
        const spent = Number(data.spentAmount) || 0;
        const poofAmount = Number(data.poofProfitAmount) || 0;
        const poofProfit =
            data.poofProfitType === "percentage"
                ? (billed * poofAmount) / 100
                : poofAmount;
        const cost = billed - poofProfit;
        return cost - spent;
    };

    return (
        <>
            <div className="mx-auto w-full max-w-6xl space-y-3 px-8 py-10">
                <Button asChild variant="ghost">
                    <Link href="/dashboard/poof">
                        <FaArrowLeftLong className="h-4 w-4" />
                        Back to Campaigns
                    </Link>
                </Button>

                <div className="w-full space-y-8">
                    {/* Campaign Header Card */}
                    <GlassCard className="overflow-hidden">
                        {/* Campaign Header with gradient background */}
                        <div className="from-primary/5 to-secondary/5 border-border/30 border-b bg-gradient-to-r p-6 sm:p-8">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0 flex-1">
                                    <h1 className="text-foreground mb-2 text-2xl font-bold sm:text-3xl">
                                        {data.project.title}
                                    </h1>
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                                        <p className="text-muted-foreground text-base sm:text-lg">
                                            {data.client.name ??
                                                "Unknown Client"}
                                        </p>
                                        <div className="flex items-center gap-2 text-sm">
                                            <CalendarDays
                                                size={16}
                                                className="text-muted-foreground flex-shrink-0"
                                            />
                                            <span className="text-muted-foreground">
                                                {formatDate(data.startDate)} -{" "}
                                                {formatDate(data.endDate)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col items-start gap-3 sm:items-end">
                                    <div className="flex items-center gap-2">
                                        <Button
                                            onClick={() => setOpenUpdate(true)}
                                            variant="outline"
                                            type="button"
                                            className="w-full sm:w-auto"
                                        >
                                            <Pencil
                                                size={16}
                                                className="mr-2"
                                            />
                                            Edit Campaign
                                        </Button>
                                        {canDelete && (
                                            <DeleteCampaign
                                                id={campaignId}
                                                navigateOnSuccess
                                            />
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {/* Status Badge */}
                                        <span
                                            className={cn(
                                                "rounded-full border px-3 py-1 text-xs font-medium uppercase sm:px-4 sm:py-2 sm:text-sm",
                                                getStatusClasses(data.status)
                                            )}
                                        >
                                            {Capitalize(data.status)}
                                        </span>
                                        {/* Billing Status Badge */}
                                        <span
                                            className={cn(
                                                "rounded-full border px-3 py-1 text-xs font-medium uppercase sm:px-4 sm:py-2 sm:text-sm",
                                                getBillingStatusClasses(
                                                    data.billingStatus
                                                )
                                            )}
                                        >
                                            {Capitalize(data.billingStatus)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </GlassCard>

                    {/* Main Content Grid */}
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                        {/* Financial Information */}
                        <div className="space-y-6">
                            <h2 className="text-foreground text-2xl font-bold">
                                Financial Information
                            </h2>
                            <div className="space-y-4">
                                <InfoCard
                                    title="Billed Amount"
                                    value={
                                        data.billedAmount
                                            ? `$${Number(
                                                  data.billedAmount
                                              ).toLocaleString(undefined, {
                                                  minimumFractionDigits: 2,
                                                  maximumFractionDigits: 2,
                                              })}`
                                            : null
                                    }
                                    icon={<DollarSign size={20} />}
                                />

                                <InfoCard
                                    title="Spent Amount"
                                    value={`$${Number(
                                        data.spentAmount
                                    ).toLocaleString(undefined, {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}`}
                                    icon={<DollarSign size={20} />}
                                />

                                <InfoCard
                                    title="POOF Target"
                                    value={formatPoofProfit(
                                        data.poofProfitAmount,
                                        data.poofProfitType
                                    )}
                                    icon={<DollarSign size={20} />}
                                />

                                <InfoCard
                                    title="Owed Amount"
                                    value={`$${calculateOwedAmount().toLocaleString(
                                        undefined,
                                        {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        }
                                    )}`}
                                    icon={<DollarSign size={20} />}
                                />
                            </div>
                        </div>

                        {/* Campaign Details */}
                        <div className="space-y-6">
                            <h2 className="text-foreground text-2xl font-bold">
                                Campaign Details
                            </h2>

                            <div className="space-y-4">
                                <InfoCard
                                    title="Start Date"
                                    value={formatDate(data.startDate)}
                                    icon={<CalendarDays size={20} />}
                                />

                                <InfoCard
                                    title="End Date"
                                    value={formatDate(data.endDate)}
                                    icon={<CalendarDays size={20} />}
                                />

                                <InfoCard
                                    title="Status"
                                    value={Capitalize(data.status)}
                                    icon={<Folder size={20} />}
                                />

                                <InfoCard
                                    title="Billing Status"
                                    value={Capitalize(data.billingStatus)}
                                    icon={<DollarSign size={20} />}
                                />

                                <InfoCard
                                    title="Created By"
                                    value={data.createdBy?.name ?? "Unknown"}
                                    icon={<User size={20} />}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Additional Links */}
                    {data.additionalLinks &&
                        data.additionalLinks.length > 0 && (
                            <div className="space-y-6">
                                <h2 className="text-foreground text-2xl font-bold">
                                    Additional Links
                                </h2>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {data.additionalLinks.map((link, index) => (
                                        <GlassCard key={index} className="p-4">
                                            <a
                                                href={
                                                    link.link.startsWith("http")
                                                        ? link.link
                                                        : `https://${link.link}`
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-primary flex items-start gap-2 hover:underline"
                                            >
                                                <ExternalLink
                                                    size={16}
                                                    className="mt-0.5 shrink-0"
                                                />
                                                <span className="break-words">
                                                    {link.description || "Link"}
                                                </span>
                                            </a>
                                        </GlassCard>
                                    ))}
                                </div>
                            </div>
                        )}

                    {/* Attachment Section */}
                    <div className="space-y-6">
                        <h2 className="text-foreground text-2xl font-bold">
                            Attachment
                        </h2>

                        {data.file?.url ? (
                            <GlassCard className="p-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-lg">
                                            <Download size={20} />
                                        </div>
                                        <div>
                                            <h4 className="text-foreground mb-1 text-sm font-semibold">
                                                Campaign Attachment
                                            </h4>
                                            <p className="text-muted-foreground text-xs">
                                                {data.project.title}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() =>
                                            downloadFile(
                                                data.file.url!,
                                                `${data.project.title}-${data.file.id}`
                                            )
                                        }
                                        className="bg-secondary text-secondary-foreground hover:bg-secondary/80 flex items-center gap-2 rounded-lg px-4 py-2 font-medium transition-all"
                                    >
                                        <Download size={16} />
                                        Download
                                    </button>
                                </div>
                            </GlassCard>
                        ) : (
                            <GlassCard className="p-6">
                                <div className="border-border border-t pt-4">
                                    <p className="text-muted-foreground text-sm italic">
                                        No attachment provided for this
                                        campaign.
                                    </p>
                                </div>
                            </GlassCard>
                        )}
                    </div>

                    {/* Campaign Logs */}
                    <CampaignLogs logs={data?.logs} />
                </div>
            </div>

            {openUpdate && (
                <UpdateCampaign
                    open={openUpdate}
                    defaultData={data}
                    setOpen={(v) => setOpenUpdate(v)}
                />
            )}
        </>
    );
}

// Reusable InfoCard component
function InfoCard({
    title,
    value,
    icon,
    type = "normal",
}: {
    title: string;
    value: string | null;
    icon: React.ReactNode;
    type?: "link" | "mail" | "normal";
}) {
    const content = value ? (
        type === "link" ? (
            <a
                href={value.startsWith("http") ? value : `https://${value}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary flex items-center gap-1 hover:underline"
            >
                <span className="truncate">{value}</span>
                <ExternalLink size={12} />
            </a>
        ) : type === "mail" ? (
            <a
                href={`mailto:${value}`}
                className="text-primary hover:underline"
            >
                {value}
            </a>
        ) : (
            <span className="text-foreground">{value}</span>
        )
    ) : (
        <span className="text-muted-foreground italic">Not provided</span>
    );

    return (
        <GlassCard className="p-4">
            <div className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg">
                    {icon}
                </div>
                <div className="min-w-0 flex-1">
                    <h4 className="text-foreground mb-1 text-sm font-semibold">
                        {title}
                    </h4>
                    <div className="text-sm">{content}</div>
                </div>
            </div>
        </GlassCard>
    );
}
