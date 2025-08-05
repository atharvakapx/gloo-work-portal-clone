import { useClient } from "@/hooks/clients/useClient";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useParams } from "next/navigation";

export function ClientDetails() {
    const params = useParams();
    const clientId = params.clientId as string;

    const { data, isLoading, isError } = useClient(clientId);

    if (isLoading) return <PageLoading />;

    if (isError) return <PageError />;

    if (!data) return null;

    return (
        <div className="w-full">
            <div className="mx-auto w-full max-w-4xl space-y-6 p-8">
                {/* Client Header Card */}
                <div className="bg-card rounded-xl border p-8 shadow-md">
                    <h1 className="text-foreground mb-2 text-2xl font-bold">
                        {data.name}
                    </h1>
                    {data.description && (
                        <p className="text-muted-foreground mb-4 text-base">
                            {data.description}
                        </p>
                    )}

                    <div className="text-muted-foreground flex flex-wrap gap-4 text-sm">
                        <div>
                            <span className="text-foreground font-medium">
                                Type:
                            </span>{" "}
                            {data.type}
                        </div>
                        <div>
                            <span className="text-foreground font-medium">
                                Status:
                            </span>{" "}
                            {data.isActive ? (
                                <span className="text-green-600 dark:text-green-400">
                                    Active
                                </span>
                            ) : (
                                <span className="text-red-600 dark:text-red-400">
                                    Inactive
                                </span>
                            )}
                        </div>
                        <div>
                            <span className="text-foreground font-medium">
                                Created By:
                            </span>{" "}
                            {data.createdBy?.name ?? "Unknown"}
                        </div>
                    </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <InfoCard title="Phone" value={data.phone} />
                    <InfoCard title="Email" value={data.email} />
                    <InfoCard title="Website" value={data.website} isLink />
                    <InfoCard title="Address" value={data.address} />
                </div>

                {/* Notes Section */}
                {data.notes && (
                    <div className="bg-muted rounded-lg border p-6">
                        <h3 className="text-foreground mb-2 text-lg font-semibold">
                            Notes
                        </h3>
                        <p className="text-muted-foreground whitespace-pre-line">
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
    isLink = false,
}: {
    title: string;
    value: string | null;
    isLink?: boolean;
}) {
    return (
        <div className="bg-card rounded-lg border p-5 shadow-sm">
            <h4 className="text-muted-foreground mb-1 text-sm font-medium">
                {title}
            </h4>
            {value ? (
                isLink ? (
                    <a
                        href={
                            value.startsWith("http")
                                ? value
                                : `https://${value}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary break-all hover:underline"
                    >
                        {value}
                    </a>
                ) : (
                    <p className="text-foreground break-words">{value}</p>
                )
            ) : (
                <p className="text-muted-foreground italic">Not provided</p>
            )}
        </div>
    );
}
