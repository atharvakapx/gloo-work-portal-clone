import type { Service } from "@gloo-work-portal/api-types";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { DollarSign } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { GlassCard, GlassFormSection } from "../ui/glass";

export function TotalCosts() {
    const { watch } = useFormContext();
    const totalExternalCosts = watch("totalExternalCosts", 0) as number;

    const selectedServices = (watch("services") as Service[]) || [];

    // aggregate selected service costs
    const baseCost = selectedServices.reduce(
        (acc, s) => acc + Number(s.baseCost || 0),
        0
    );

    const suggestCost = selectedServices.reduce(
        (acc, s) => acc + Number(s.suggestedCost || 0),
        0
    );

    const agencyCost = selectedServices.reduce(
        (acc, s) => acc + Number(s.agencyCost || 0),
        0
    );

    return (
        <GlassFormSection
            title="Total Costs"
            icon={<DollarSign className="size-5" />}
        >
            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
                {/* --- Team Cost Summary --- */}
                <GlassCard className="bg-card text-card-foreground flex flex-col gap-6 p-6 text-center shadow-md">
                    <h2 className="text-xl font-semibold tracking-tight">
                        💼 Team Cost Summary
                    </h2>

                    <div className="mt-2 flex flex-col gap-4">
                        <CostLine label="Minimum Team Cost" value={baseCost} />
                        <CostLine
                            label="Suggested Team Cost"
                            value={suggestCost}
                        />
                        <CostLine
                            label="Agency Rate Team Cost"
                            value={agencyCost}
                        />
                    </div>
                </GlassCard>

                {/* --- Grand Total --- */}
                <GlassCard className="bg-card text-card-foreground flex flex-col gap-6 p-6 text-center shadow-md">
                    <h2 className="text-xl font-semibold tracking-tight">
                        🧾 Grand Total (Team + External)
                    </h2>

                    <div className="mt-2 flex flex-col gap-4">
                        <CostLine
                            label="Minimum Total Cost"
                            value={totalExternalCosts + baseCost}
                            highlight
                        />

                        <CostLine
                            label="Suggested Total Cost"
                            value={totalExternalCosts + suggestCost}
                            highlight
                        />

                        <CostLine
                            label="Agency Rate Total"
                            value={totalExternalCosts + agencyCost}
                            highlight
                        />
                    </div>
                </GlassCard>
            </div>
        </GlassFormSection>
    );
}

function CostLine({
    label,
    value,
    highlight = false,
}: {
    label: string;
    value: number;
    highlight?: boolean;
}) {
    return (
        <div
            className={`border-border flex flex-col items-center justify-between border-b py-2 transition-colors sm:flex-row ${
                highlight
                    ? "text-primary font-semibold"
                    : "text-muted-foreground"
            }`}
        >
            <span className="text-sm sm:text-base">{label}</span>
            <span className="text-lg font-medium">
                S$ {formatNumber(value, true)}
            </span>
        </div>
    );
}
