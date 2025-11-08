import { formatNumber } from "@gloo-work-portal/utils/general";
import { Package } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { GlassCard, GlassFormSection, GlassInputField } from "../ui/glass";

export function ExternalCosts() {
    const {
        control,
        register,
        formState: { errors },
        watch,
        setValue,
    } = useFormContext();

    const externalCost = watch("externalCost", 0) as number;
    const agencyMargin = watch("agencyMargin", 0) as number;

    const totalExternalCosts = useMemo(() => {
        return externalCost + (externalCost * agencyMargin) / 100;
    }, [externalCost, agencyMargin]);

    useEffect(() => {
        setValue("totalExternalCosts", totalExternalCosts);
    }, [totalExternalCosts, setValue]);

    return (
        <GlassFormSection
            title="External Costs"
            description="Add any external costs to the quotation."
            icon={<Package className="size-5" />}
        >
            <div className="grid grid-cols-2 gap-8">
                {/* cost */}
                <GlassInputField
                    label="External Cost (S$)"
                    placeholder="Enter external cost"
                    register={register}
                    error={errors.externalCost?.message as string}
                    name="externalCost"
                    prefix="S$"
                    type="number"
                    defaultValue={externalCost}
                    registerOptions={{
                        valueAsNumber: true,
                    }}
                />

                {/* agency margin */}
                <GlassInputField
                    label="Agency Margin (%)"
                    placeholder="Enter agency margin"
                    register={register}
                    error={errors.agencyMargin?.message as string}
                    name="agencyMargin"
                    prefix="%"
                    type="number"
                    defaultValue={agencyMargin}
                    registerOptions={{
                        valueAsNumber: true,
                    }}
                />
            </div>

            {totalExternalCosts > 0 && (
                <GlassCard className="mt-8 flex flex-col items-center gap-3 p-4">
                    <span className="text-lg font-medium">
                        Total External Costs
                    </span>
                    <span className="text-2xl font-bold">
                        S$ {formatNumber(totalExternalCosts)}
                    </span>
                </GlassCard>
            )}
        </GlassFormSection>
    );
}
