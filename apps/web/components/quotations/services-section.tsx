import { useServices } from "@/hooks/services/useServices";
import type { Service } from "@gloo-work-portal/api-types";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { useFormContext } from "react-hook-form";
import { GlassCard } from "../ui/glass";

export function ServicesSection() {
    const { data, isLoading, isError } = useServices({
        noPagination: true,
    });

    const { watch, setValue } = useFormContext();

    const selectedServices = (watch("services") as Service[]) || [];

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

    function handleToggle(service: Service) {
        const alreadySelected = selectedServices.some(
            (s) => s.id === service.id
        );
        const updated = alreadySelected
            ? selectedServices.filter((s) => s.id !== service.id)
            : [...selectedServices, service];
        setValue("services", updated);
    }

    return (
        <div className="flex w-full flex-col gap-4">
            {data.services?.map((service) => {
                const isSelected = selectedServices.some(
                    (s) => s.id === service.id
                );

                return (
                    <GlassCard
                        key={service.id}
                        onClick={() => handleToggle(service)}
                        className={cn(
                            "flex cursor-pointer flex-col gap-5 border p-4 transition-colors",
                            isSelected
                                ? "border-primary bg-primary/10"
                                : "hover:bg-accent/20 border-border"
                        )}
                    >
                        {/* name | cost */}
                        <div className="flex items-center justify-between p-4">
                            <h3 className="text-foreground text-lg font-medium">
                                {service.name}
                            </h3>

                            <span className="text-primary font-medium">
                                S$ {formatNumber(service.agencyCost)}
                            </span>
                        </div>

                        {/* users */}
                        <div className="text-muted-foreground flex flex-col items-start gap-2">
                            {service?.assignedUsers?.map((user) => (
                                <div
                                    key={user.userId}
                                    className="border-border flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                                >
                                    <h4>{user.user.name}</h4>
                                    <div className="bg-accent/50 flex items-center gap-3 rounded-lg px-3 py-1 text-xs">
                                        <span>
                                            S Hours:{" "}
                                            {formatNumber(user.sHours, true, 1)}
                                        </span>
                                        <span>
                                            NS Hours:{" "}
                                            {formatNumber(
                                                user.nsHours,
                                                true,
                                                1
                                            )}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </GlassCard>
                );
            })}
        </div>
    );
}
