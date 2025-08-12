import { useClient } from "@/hooks/clients/useClient";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { Building2, Globe, Mail, Phone, User } from "lucide-react";
import { useParams } from "next/navigation";
import type React from "react";

export function ClientDetails() {
    const params = useParams();
    const clientId = params.clientId as string;

    const { data, isLoading, isError } = useClient(clientId);

    if (isLoading) return <PageLoading />;

    if (isError) return <PageError />;

    if (!data) return null;

    return (
        <div className="w-full">
            <div className="mx-auto w-full max-w-4xl space-y-8 p-8">
                {/* Client Hero Header */}
                <div className="bg-card rounded-2xl p-10 shadow-xl">
                    <div className="flex items-center space-x-4">
                        <h1 className="text-4xl font-bold leading-tight">
                            {data.name}
                        </h1>
                        <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                                data.isActive
                                    ? "bg-green-500 text-white"
                                    : "bg-red-500 text-white"
                            }`}
                        >
                            {data.isActive ? "Active" : "Inactive"}
                        </span>
                    </div>
                    {data.description && (
                        <p className="text-muted-foreground mt-2 max-w-2xl text-lg">
                            {data.description}
                        </p>
                    )}

                    <div className="text-muted-foreground mt-6 flex flex-wrap items-center gap-6 text-sm">
                        <div className="flex items-center gap-2">
                            <User size={16} className="text-secondary" />
                            <span>
                                Created By:{" "}
                                <span className="font-medium">
                                    {data.createdBy?.name || "Unknown"}
                                </span>
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Building2 size={16} className="text-secondary" />
                            <span>
                                Type:{" "}
                                <span className="border-border rounded-full border px-3 py-1 font-medium capitalize">
                                    {data.type}
                                </span>
                            </span>
                        </div>
                    </div>
                </div>

                {/* Detailed Information Grid */}
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
                    <InfoCard
                        title="Created By"
                        value={data.createdBy.name}
                        icon={<User size={20} />}
                    />
                </div>

                {/* Notes Section */}
                {data.notes && (
                    <div className="bg-card-background border-border rounded-lg border p-6 shadow-md">
                        <h3 className="text-xl font-semibold">Notes</h3>
                        <p className="text-muted-foreground mt-2 whitespace-pre-line">
                            {data.notes}
                        </p>
                    </div>
                )}
            </div>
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
        <div className="bg-card rounded-lg border p-5 shadow-sm">
            <div className="flex items-center gap-3">
                <div className="bg-secondary/20 text-secondary flex h-10 w-10 items-center justify-center rounded-md">
                    {icon}
                </div>
                <div>
                    <h4 className="text-muted-foreground text-sm font-medium">
                        {title}
                    </h4>
                    <p className="mt-1 text-sm">{content}</p>
                </div>
            </div>
        </div>
    );
}
