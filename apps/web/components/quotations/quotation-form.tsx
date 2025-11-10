import type { Service } from "@gloo-work-portal/api-types";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { DollarSign } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { GlassFormSection, GlassSelectField } from "../ui/glass";

type PricingType = "base" | "agency" | "recommended";

export function QuotationForm() {
    const { control, formState, watch, setValue } = useFormContext();
    const services = watch("services") as Service[] | undefined;
    const selectedServices = useMemo(() => services || [], [services]);
    const totalExternalCosts = watch("totalExternalCosts", 0) as number;

    // Calculate costs
    const baseCost = useMemo(
        () =>
            selectedServices.reduce(
                (acc, s) => acc + Number(s.baseCost || 0),
                0
            ),
        [selectedServices]
    );

    const suggestCost = useMemo(
        () =>
            selectedServices.reduce(
                (acc, s) => acc + Number(s.suggestedCost || 0),
                0
            ),
        [selectedServices]
    );

    const agencyCost = useMemo(
        () =>
            selectedServices.reduce(
                (acc, s) => acc + Number(s.agencyCost || 0),
                0
            ),
        [selectedServices]
    );

    // Calculate total prices
    const baseTotal = baseCost + totalExternalCosts;
    const suggestTotal = suggestCost + totalExternalCosts;
    const agencyTotal = agencyCost + totalExternalCosts;

    // Generate options with prices
    const pricingOptions = useMemo(
        () => [
            {
                value: "base" as PricingType,
                label: `Minimum Cost - S$ ${formatNumber(baseTotal, true)}`,
            },
            {
                value: "recommended" as PricingType,
                label: `Suggested Cost - S$ ${formatNumber(suggestTotal, true)}`,
            },
            {
                value: "agency" as PricingType,
                label: `Agency Rate Cost - S$ ${formatNumber(agencyTotal, true)} (Recommended)`,
            },
        ],
        [baseTotal, agencyTotal, suggestTotal]
    );

    // Set default value to recommended
    useEffect(() => {
        const currentValue = watch("pricingType");

        console.log({ currentValue });

        if (!currentValue) {
            setValue("pricingType", "agency");
        }
    }, [setValue, watch]);

    return (
        <div className="flex w-full flex-col gap-6">
            <GlassFormSection
                title="Pricing Information"
                description="Select the pricing type for the quotation."
                icon={<DollarSign className="size-5" />}
            >
                <GlassSelectField
                    name="pricingType"
                    label="Pricing Type"
                    control={control}
                    options={pricingOptions}
                    placeholder="Select pricing type"
                    required
                    className="w-full"
                    error={formState.errors.pricingType?.message as string}
                />
            </GlassFormSection>
        </div>
    );
}
