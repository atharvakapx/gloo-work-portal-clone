"use client";

import { GlassCard } from "@/components/ui/glass";
import { useLead } from "@/hooks/leads/useLead";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import {
    APPS,
    APP_ACCESS_TYPES,
    LEAD_STATUS,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { format } from "date-fns";
import {
    Building2,
    Calendar,
    Clock,
    DollarSign,
    ExternalLink,
    FileText,
    FolderPlus,
    Globe,
    Mail,
    Paperclip,
    Pencil,
    Target,
    TrendingUp,
    Trophy,
    User,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import type React from "react";
import { useMemo, useState } from "react";
import { FaArrowLeftLong } from "react-icons/fa6";
import { LeadLogs } from "./lead-logs";
import { UpdateLead } from "./update-lead";

export function LeadDetails() {
    const params = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();
    const leadId = params.leadId as string;
    const redirectView = searchParams.get("redirectView") ?? "kanban";

    const { data, isLoading, isError } = useLead(leadId);
    const [editOpen, setEditOpen] = useState(false);
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const isAdmin = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.SALES_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

    function handleConvertToProject() {
        if (!data) return;

        const params = new URLSearchParams();

        if (data.projectName) {
            params.set("title", data.projectName);
        }
        params.set("type", data.classification);
        params.set("fromLead", data.id);

        router.push(`/dashboard/projects/create?${params.toString()}`);
    }

    if (isLoading) return <PageLoading />;

    if (isError) return <PageError />;

    if (!data) return null;

    return (
        <div className="mx-auto w-full max-w-6xl space-y-3 px-8 py-10">
            <div className="flex items-center justify-between gap-4">
                <Button asChild variant="ghost">
                    <Link href={`/dashboard/leads?view=${redirectView}`}>
                        <FaArrowLeftLong className="h-4 w-4" />
                        Back
                    </Link>
                </Button>

                {/* Convert to Project Button - show only when status is "won" and admin */}
                {isAdmin && data.status === LEAD_STATUS.WON && (
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleConvertToProject}
                        className="gap-2"
                    >
                        <FolderPlus className="h-4 w-4" />
                        Convert to Project
                    </Button>
                )}
            </div>

            <div className="w-full space-y-8">
                {/* Lead Header Card */}
                <GlassCard className="overflow-hidden">
                    {/* Lead Header with gradient background */}
                    <div className="from-primary/5 to-secondary/5 border-border/30 border-b bg-gradient-to-r p-8">
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <h1 className="text-foreground mb-2 text-3xl font-bold">
                                    {data.projectName || "General Lead"}
                                </h1>
                                <p className="text-muted-foreground mb-4 text-lg">
                                    {data.companyName}
                                </p>
                                {data.companyUrl && (
                                    <a
                                        href={
                                            data.companyUrl.startsWith("http")
                                                ? data.companyUrl
                                                : `https://${data.companyUrl}`
                                        }
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-primary flex items-center gap-2 text-sm hover:underline"
                                    >
                                        <Globe size={14} />
                                        Visit Website
                                        <ExternalLink size={12} />
                                    </a>
                                )}
                            </div>
                            <div className="flex flex-col items-end gap-3">
                                {/* Edit Button - admin only */}
                                {isAdmin && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setEditOpen(true)}
                                        className="gap-2"
                                    >
                                        <Pencil className="h-4 w-4" />
                                        Edit Lead
                                    </Button>
                                )}
                                {/* Status Badge */}
                                <span
                                    className={cn(
                                        "rounded-full border px-4 py-2 text-sm font-medium",
                                        {
                                            "border-blue-200 bg-blue-50 text-blue-800":
                                                data.status === "new",
                                            "border-yellow-200 bg-yellow-50 text-yellow-800":
                                                data.status === "qualified",
                                            "border-purple-200 bg-purple-50 text-purple-800":
                                                data.status === "in_progress",
                                            "border-orange-200 bg-orange-50 text-orange-800":
                                                data.status === "with_client",
                                            "border-green-200 bg-green-50 text-green-800":
                                                data.status === "won",
                                            "border-red-200 bg-red-50 text-red-800":
                                                data.status === "lost",
                                            "border-gray-200 bg-gray-50 text-gray-800":
                                                data.status === "ghosted",
                                        }
                                    )}
                                >
                                    {Capitalize(data.status.replace("_", " "))}
                                </span>
                                {/* Priority Badge */}
                                <span
                                    className={cn(
                                        "rounded-full border px-3 py-1 text-xs font-semibold",
                                        data.classification === "project"
                                            ? "bg-destructive text-destructive-foreground border-destructive"
                                            : "bg-primary text-primary-foreground border-primary"
                                    )}
                                >
                                    {Capitalize(data.classification)}
                                </span>
                            </div>
                        </div>

                        {/* Key Metrics Row */}
                        <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
                            <DetailItem
                                icon={
                                    <TrendingUp
                                        size={16}
                                        className="text-primary flex-shrink-0"
                                    />
                                }
                                label="Confidence"
                                value={`${data.confidence}%`}
                            />
                            <DetailItem
                                icon={
                                    <FileText
                                        size={16}
                                        className="text-primary flex-shrink-0"
                                    />
                                }
                                label="Type"
                                value={Capitalize(data.type)}
                            />
                            <DetailItem
                                icon={
                                    <Target
                                        size={16}
                                        className="text-primary flex-shrink-0"
                                    />
                                }
                                label="Owner"
                                value={data.owner.name}
                            />
                        </div>
                    </div>
                </GlassCard>

                {/* Main Content */}
                <div className="flex flex-col gap-8">
                    {/* Contact Information */}
                    <div className="space-y-6">
                        <h2 className="text-foreground text-2xl font-bold">
                            Contact Information
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            <InfoCard
                                title="Contact Person"
                                value={data.contactName}
                                icon={<User size={20} />}
                            />

                            {data.contactEmail && (
                                <InfoCard
                                    title="Email"
                                    value={data.contactEmail}
                                    icon={<Mail size={20} />}
                                    type="mail"
                                />
                            )}

                            <InfoCard
                                title="Company"
                                value={data.companyName}
                                icon={<Building2 size={20} />}
                            />

                            {data.companyUrl && (
                                <InfoCard
                                    title="Website"
                                    value={data.companyUrl}
                                    icon={<Globe size={20} />}
                                    type="link"
                                />
                            )}
                        </div>
                    </div>

                    {/* Financial Information */}
                    <div className="space-y-6">
                        <h2 className="text-foreground text-2xl font-bold">
                            Financial Details
                        </h2>

                        <div className="grid grid-cols-2 gap-4">
                            <InfoCard
                                title="Estimated Revenue"
                                value={
                                    data.estimatedValue
                                        ? `$${Number(data.estimatedValue).toLocaleString()}`
                                        : null
                                }
                                icon={<DollarSign size={20} />}
                            />

                            <InfoCard
                                title="Estimated Cost"
                                value={
                                    data.estimatedCost
                                        ? `$${Number(data.estimatedCost).toLocaleString()}`
                                        : null
                                }
                                icon={<DollarSign size={20} />}
                            />

                            <InfoCard
                                title="Net Value"
                                value={
                                    data.estimatedValue
                                        ? `$${(Number(data.estimatedValue) - Number(data.estimatedCost || 0)).toLocaleString()}`
                                        : null
                                }
                                icon={<TrendingUp size={20} />}
                            />

                            {data.file?.url && (
                                <InfoCard
                                    title="Attachment"
                                    value={data.file.url}
                                    icon={<Paperclip size={20} />}
                                    type="link"
                                />
                            )}
                        </div>
                    </div>

                    {/* Timeline Information */}
                    <div className="space-y-6">
                        <h2 className="text-foreground text-2xl font-bold">
                            Timeline
                        </h2>

                        <div className="grid grid-cols-2 gap-4">
                            <InfoCard
                                title="Created Date"
                                value={format(
                                    new Date(data.createdAt),
                                    "MMMM dd, yyyy"
                                )}
                                icon={<Clock size={20} />}
                            />

                            <InfoCard
                                title="Expected Close Date"
                                value={
                                    data.estimatedCloseDate
                                        ? format(
                                              new Date(data.estimatedCloseDate),
                                              "MMMM dd, yyyy"
                                          )
                                        : null
                                }
                                icon={<Calendar size={20} />}
                            />

                            <InfoCard
                                title="Created By"
                                value={data.createdBy.name}
                                icon={<Users size={20} />}
                            />

                            {data.wonAt && (
                                <InfoCard
                                    title="Won Date"
                                    value={format(
                                        new Date(data.wonAt),
                                        "MMMM dd, yyyy"
                                    )}
                                    icon={<Trophy size={20} />}
                                />
                            )}
                        </div>
                    </div>
                </div>

                {/* Confidence Progress */}
                <div className="space-y-6">
                    <h2 className="text-foreground text-2xl font-bold">
                        Lead Progress
                    </h2>
                    <GlassCard className="p-6">
                        <div className="mb-2 flex items-center justify-between">
                            <span className="text-foreground font-medium">
                                Confidence Level
                            </span>
                            <span className="text-foreground font-bold">
                                {data.confidence}%
                            </span>
                        </div>
                        <div className="bg-muted h-3 overflow-hidden rounded-full">
                            <div
                                className="bg-primary h-full rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${data.confidence}%` }}
                            />
                        </div>
                        <p className="text-muted-foreground mt-2 text-sm">
                            {data.confidence >= 75
                                ? "High confidence - likely to close"
                                : data.confidence >= 50
                                  ? "Moderate confidence - needs attention"
                                  : "Low confidence - requires nurturing"}
                        </p>
                    </GlassCard>
                </div>

                {/* Additional Links */}
                {data.additionalLinks && data.additionalLinks.length > 0 && (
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
                                            className="shrink-0"
                                        />
                                        <span className="break-words">
                                            {link.description}
                                        </span>
                                    </a>
                                </GlassCard>
                            ))}
                        </div>
                    </div>
                )}

                <LeadLogs logs={data?.logs} />
            </div>

            {/* Edit Lead Modal - admin only */}
            {isAdmin && (
                <UpdateLead
                    open={editOpen}
                    setOpen={setEditOpen}
                    defaultData={data}
                />
            )}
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
                <span className="text-foreground break-words font-semibold">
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
