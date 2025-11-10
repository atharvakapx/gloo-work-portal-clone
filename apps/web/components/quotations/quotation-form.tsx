import type { Client, Project, Service } from "@gloo-work-portal/api-types";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { DollarSign, FolderOpen, User2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useFormContext } from "react-hook-form";
import {
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
    GlassTextareaField,
} from "../ui/glass";

type PricingType = "base" | "agency" | "suggested";

export function QuotationForm() {
    const { control, formState, watch, setValue } = useFormContext();
    const services = watch("services") as Service[] | undefined;
    const project = watch("project") as Project | undefined;
    const client = watch("client") as Client | undefined;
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
                value: "suggested" as PricingType,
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

        if (!currentValue) {
            setValue("pricingType", "agency");
        }
    }, [setValue, watch]);

    return (
        <div className="flex w-full flex-col gap-6">
            {/* Client Information */}
            <GlassFormSection
                title="Client Information"
                description="View the client information for the quotation."
                icon={<User2 className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassInputField
                        label="Organization Name"
                        placeholder="Enter organization name"
                        defaultValue={client?.organizationName ?? "Unknown"}
                        disabled
                    />

                    <GlassInputField
                        label="Primary Contact"
                        placeholder="Enter primary contact"
                        defaultValue={
                            client?.clientContacts?.find((c) => c.isPrimary)
                                ?.name ?? "Unknown"
                        }
                        disabled
                    />

                    <GlassInputField
                        label="Start Date"
                        placeholder="Enter start date"
                        defaultValue={client?.phone ?? "N/A"}
                        disabled
                    />

                    <GlassInputField
                        label="Website"
                        placeholder="Enter website"
                        defaultValue={client?.website ?? "N/A"}
                        disabled
                    />

                    <GlassTextareaField
                        label="Address"
                        placeholder="Enter address"
                        defaultValue={client?.address ?? "N/A"}
                        disabled
                    />
                </div>
            </GlassFormSection>

            {/* Project Information */}
            <GlassFormSection
                title="Project Information"
                description="View the project information for the quotation."
                icon={<FolderOpen className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassInputField
                        label="Project Title"
                        placeholder="Enter project title"
                        defaultValue={project?.title}
                        disabled
                    />

                    <GlassInputField
                        label="Status"
                        placeholder="Enter status"
                        defaultValue={project?.status}
                        disabled
                    />

                    {project?.startDate && (
                        <GlassInputField
                            label="Start Date"
                            placeholder="Enter start date"
                            defaultValue={formatDate(project?.startDate)}
                            disabled
                        />
                    )}

                    {project?.endDate && (
                        <GlassInputField
                            label="End Date"
                            placeholder="Enter end date"
                            defaultValue={formatDate(project?.endDate)}
                            disabled
                        />
                    )}
                </div>
            </GlassFormSection>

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
