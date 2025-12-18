"use client";

import { GlassCard } from "@/components/ui/glass";
import { useQuotation } from "@/hooks/quotations/useQuotation";
import { QUOTATION_STATUS } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    Building2,
    DollarSign,
    FolderOpen,
    Package,
    TrendingUp,
    User,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type React from "react";
import { FaArrowLeftLong } from "react-icons/fa6";
import { QuotationPDFActions } from "./quotation-pdf-actions";

export function QuotationDetails() {
    const params = useParams();
    const quotationId = params.quotationId as string;

    const { data, isLoading, isError } = useQuotation(quotationId);

    if (isLoading) return <PageLoading />;

    if (isError) return <PageError />;

    if (!data) return null;

    const getServiceCost = (service: (typeof data.services)[0]) => {
        switch (data.pricingType) {
            case "minimum":
                return Number(service.baseCost || 0);
            case "agency":
                return Number(service.agencyCost || 0);
            case "suggested":
                return Number(service.suggestedCost || 0);
            default:
                return 0;
        }
    };

    const servicesTotal =
        data.services?.reduce(
            (acc, service) => acc + getServiceCost(service),
            0
        ) || 0;

    return (
        <div className="mx-auto w-full max-w-6xl space-y-3 px-8 py-10">
            <Button asChild variant="ghost">
                <Link href="/dashboard/quotations">
                    <FaArrowLeftLong className="h-4 w-4" />
                    Back
                </Link>
            </Button>

            <div className="w-full space-y-8">
                {/* Header Card */}
                <GlassCard className="overflow-hidden">
                    <div className="from-primary/5 to-secondary/5 border-border/30 border-b bg-gradient-to-r p-8">
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <h1 className="text-foreground mb-2 text-3xl font-bold">
                                    Quotation
                                </h1>
                                <p className="text-muted-foreground mb-4 text-lg">
                                    {data.project.title || "Untitled Project"}
                                </p>
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2">
                                        <User
                                            size={16}
                                            className="text-primary flex-shrink-0"
                                        />
                                        <span className="text-muted-foreground text-base">
                                            Created by:{" "}
                                            <span className="text-foreground font-semibold">
                                                {data.createdBy.name}
                                            </span>
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col items-end gap-3">
                                {/* Status Badge */}
                                <span
                                    className={cn(
                                        "rounded-full border px-4 py-2 text-sm font-medium",
                                        {
                                            "border-yellow-200 bg-yellow-50 text-yellow-800":
                                                data.status ===
                                                QUOTATION_STATUS.PENDING,
                                            "border-green-200 bg-green-50 text-green-800":
                                                data.status ===
                                                QUOTATION_STATUS.APPROVED,
                                            "border-red-200 bg-red-50 text-red-800":
                                                data.status ===
                                                QUOTATION_STATUS.REJECTED,
                                        }
                                    )}
                                >
                                    {Capitalize(data.status)}
                                </span>
                                {/* Pricing Type Badge */}
                                <span className="bg-primary text-primary-foreground border-primary rounded-full border px-3 py-1 text-xs font-semibold">
                                    {Capitalize(data.pricingType)} Pricing
                                </span>
                            </div>
                        </div>
                    </div>
                </GlassCard>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                    {/* Left Column - Client & Project Info */}
                    <div className="space-y-6">
                        <h2 className="text-foreground text-2xl font-bold">
                            Basic Information
                        </h2>

                        {/* Client Card */}
                        <InfoCard
                            title="Client"
                            value={data.client.name || "N/A"}
                            icon={<Building2 size={20} />}
                        />

                        {/* Project Card */}
                        <InfoCard
                            title="Project"
                            value={data.project.title || "N/A"}
                            icon={<FolderOpen size={20} />}
                        />
                    </div>

                    {/* Right Column - Pricing Summary */}
                    <div className="space-y-6">
                        <h2 className="text-foreground text-2xl font-bold">
                            Pricing Summary
                        </h2>

                        <div className="space-y-4">
                            <InfoCard
                                title="Services Total"
                                value={`S$ ${formatNumber(servicesTotal, true)}`}
                                icon={<Package size={20} />}
                            />

                            {data.totalExternalCosts &&
                                Number(data.totalExternalCosts) > 0 && (
                                    <InfoCard
                                        title="External Costs"
                                        value={`S$ ${formatNumber(data.totalExternalCosts, true)}`}
                                        icon={<TrendingUp size={20} />}
                                    />
                                )}

                            <InfoCard
                                title="Grand Total"
                                value={`S$ ${formatNumber(data.totalCost || "0", true)}`}
                                icon={<DollarSign size={20} />}
                                highlight
                            />
                        </div>
                    </div>
                </div>

                {/* Services Section */}
                {data.services && data.services.length > 0 && (
                    <div className="space-y-6">
                        <h2 className="text-foreground text-2xl font-bold">
                            Services
                        </h2>

                        <GlassCard className="overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-muted/50 border-border border-b">
                                        <tr>
                                            <th className="text-foreground px-6 py-4 text-left text-sm font-semibold">
                                                Service Name
                                            </th>
                                            <th className="text-foreground px-6 py-4 text-left text-sm font-semibold">
                                                Description
                                            </th>
                                            <th className="text-foreground px-6 py-4 text-right text-sm font-semibold">
                                                Cost (S$)
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-border divide-y">
                                        {data.services.map((service) => (
                                            <tr
                                                key={service.id}
                                                className="hover:bg-accent/30 transition-colors"
                                            >
                                                <td className="text-foreground px-6 py-4 font-medium">
                                                    {service.name}
                                                </td>
                                                <td className="text-muted-foreground px-6 py-4 text-sm">
                                                    {service.description ||
                                                        "No description"}
                                                </td>
                                                <td className="text-foreground px-6 py-4 text-right font-semibold">
                                                    {formatNumber(
                                                        getServiceCost(service),
                                                        true
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </GlassCard>
                    </div>
                )}

                {/* PDF Actions */}
                <div className="space-y-6">
                    <h2 className="text-foreground text-2xl font-bold">
                        Actions
                    </h2>
                    <QuotationPDFActions
                        client={{
                            id: data.client.id,
                            organizationName: data.client.name,
                            address: null,
                            phone: null,
                            website: null,
                            clientContacts: [],
                        }}
                        project={{
                            id: data.project.id,
                            title: data.project.title || "",
                            description: null,
                            startDate: new Date().toISOString(),
                            endDate: null,
                            status: "active",
                        }}
                        services={data.services || []}
                        pricingType={data.pricingType}
                        totalPrice={Number(data.totalCost || 0)}
                        totalExternalCosts={Number(
                            data.totalExternalCosts || 0
                        )}
                    />
                </div>
            </div>
        </div>
    );
}

// Reusable InfoCard component
function InfoCard({
    title,
    value,
    icon,
    highlight = false,
}: {
    title: string;
    value: string | null;
    icon: React.ReactNode;
    highlight?: boolean;
}) {
    return (
        <GlassCard
            className={cn("p-4", {
                "from-primary/10 to-primary/5 bg-gradient-to-br": highlight,
            })}
        >
            <div className="flex items-start gap-4">
                <div
                    className={cn(
                        "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg",
                        {
                            "bg-primary/10 text-primary": !highlight,
                            "bg-primary/20 text-primary": highlight,
                        }
                    )}
                >
                    {icon}
                </div>
                <div className="min-w-0 flex-1">
                    <h4 className="text-foreground mb-1 text-sm font-semibold">
                        {title}
                    </h4>
                    <div
                        className={cn("text-sm", {
                            "text-foreground": value,
                            "text-muted-foreground italic": !value,
                            "text-primary text-lg font-bold": highlight,
                        })}
                    >
                        {value || "Not provided"}
                    </div>
                </div>
            </div>
        </GlassCard>
    );
}
