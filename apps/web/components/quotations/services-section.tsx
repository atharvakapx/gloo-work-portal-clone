import { useServices } from "@/hooks/services/useServices";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { GlassCard } from "../ui/glass";

export function ServicesSection() {
    const { data, isLoading, isError } = useServices();

    if (isLoading) {
        return (
            <div className="flex h-full w-full items-center justify-center">
                <Spinner />
            </div>
        );
    }

    if (isError) {
        return <PageError />;
    }

    if (!data) {
        return null;
    }

    return (
        <div className="flex w-full flex-col gap-4">
            {data.services?.map((service) => (
                <GlassCard
                    key={service.id}
                    className="hover:bg-accent/20 flex cursor-pointer flex-col gap-5 p-4"
                >
                    {/* name | cost */}
                    <div className="flex items-center justify-between p-4">
                        <h3 className="text-lg font-medium">{service.name}</h3>

                        <span className="font-medium">
                            $S {formatNumber(service.agencyCost)}
                        </span>
                    </div>

                    {/* users */}
                    <div className="flex flex-col items-start gap-2">
                        {service.assignedUsers.map((user) => (
                            <div
                                key={user.userId}
                                className="border-border flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"
                            >
                                <h4>{user.user.name}</h4>
                                <div className="bg-accent-foreground/10 flex items-center gap-3 rounded-lg px-3 py-2 text-xs">
                                    <span>S Hours: {user.sHours}</span>
                                    <span>NS Hours: {user.nsHours}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </GlassCard>
            ))}
        </div>
    );
}
