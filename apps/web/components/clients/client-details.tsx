"use client";

import { GlassCard } from "@/components/ui/glass";
import { useClient } from "@/hooks/clients/useClient";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { Building2, Globe, Mail, Phone, User } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type React from "react";
import { FaArrowLeftLong } from "react-icons/fa6";

export function ClientDetails() {
    const params = useParams();
    const clientId = params.clientId as string;

    const { data, isLoading, isError } = useClient(clientId);

    if (isLoading) return <PageLoading />;

    if (isError) return <PageError />;

    if (!data) return null;

    return (
        <div className="mx-auto w-full max-w-6xl space-y-3 px-8 py-10">
            <Button asChild variant="ghost">
                <Link href="/dashboard/clients">
                    <FaArrowLeftLong className="h-4 w-4" />
                    Back
                </Link>
            </Button>

            <div className="w-full space-y-8">
                {/* Client Header Card */}
                <GlassCard className="overflow-hidden">
                    {/* Client Header with better styling */}
                    <div className="from-primary/5 to-secondary/5 border-border/30 border-b bg-gradient-to-r p-8">
                        <div className="flex items-start justify-between">
                            <div>
                                <h1 className="text-foreground mb-2 text-3xl font-bold">
                                    {data.name}
                                </h1>
                                {data.description && (
                                    <p className="text-muted-foreground max-w-2xl text-base">
                                        {data.description}
                                    </p>
                                )}
                            </div>
                            <div
                                className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium uppercase ${
                                    data.isActive
                                        ? "border border-green-200 bg-green-100 text-green-700"
                                        : "border border-red-200 bg-red-100 text-red-700"
                                }`}
                            >
                                <span>
                                    {data.isActive ? "Active" : "Inactive"}
                                </span>
                            </div>
                        </div>

                        {/* Client Core Details Grid */}
                        <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                            <DetailItem
                                icon={
                                    <User
                                        size={16}
                                        className="text-primary flex-shrink-0"
                                    />
                                }
                                label="Created By"
                                value={data.createdBy?.name || "Unknown"}
                            />
                            <DetailItem
                                icon={
                                    <Building2
                                        size={16}
                                        className="text-primary flex-shrink-0"
                                    />
                                }
                                label="Type"
                                value={data.type}
                            />
                        </div>
                    </div>
                </GlassCard>

                {/* Contact Information Section */}
                <div className="space-y-6">
                    <h2 className="text-foreground text-2xl font-bold">
                        Contact Information
                    </h2>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
                        <InfoCard
                            title="Email"
                            value={data.email}
                            icon={<Mail size={20} />}
                            type={"mail"}
                        />
                        <InfoCard
                            title="Phone"
                            value={data.phone}
                            icon={<Phone size={20} />}
                        />
                        <InfoCard
                            title="Website"
                            value={data.website}
                            icon={<Globe size={20} />}
                            type={"link"}
                        />
                        <InfoCard
                            title="Address"
                            value={data.address}
                            icon={<Building2 size={20} />}
                        />
                    </div>
                </div>

                {/* Notes Section */}
                {data.notes && (
                    <div className="space-y-6">
                        <h2 className="text-foreground text-2xl font-bold">
                            Notes
                        </h2>
                        <GlassCard className="p-6">
                            <p className="text-muted-foreground whitespace-pre-line text-base leading-relaxed">
                                {data.notes}
                            </p>
                        </GlassCard>
                    </div>
                )}
            </div>
        </div>
    );
}

function DetailItem({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string | null;
}) {
    return (
        <div className="flex items-center gap-3">
            {icon}
            <span className="text-muted-foreground text-base">
                {label}:{" "}
                <span className="text-foreground break-words font-semibold capitalize">
                    {value ?? "N/A"}
                </span>
            </span>
        </div>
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
                className="text-primary hover:underline"
            >
                {value}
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
        <GlassCard className="p-6">
            <div className="flex items-start gap-4">
                <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-lg">
                    {icon}
                </div>
                <div className="flex-1">
                    <h4 className="text-foreground mb-1 text-sm font-semibold">
                        {title}
                    </h4>
                    <div className="text-base">{content}</div>
                </div>
            </div>
        </GlassCard>
    );
}
