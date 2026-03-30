import { useClient } from "@/hooks/clients/useClient";
import { useQuotationProject } from "@/hooks/quotations/useQuotationProject";
import type { Service } from "@gloo-work-portal/api-types";
import { QUOTATION_PRICING_TYPES } from "@gloo-work-portal/constants/db";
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

export function QuotationForm() {
    const { control, formState, watch, setValue, register } = useFormContext();
    const services = watch("services") as Service[] | undefined;
    const projectId = watch("projectId") as string | undefined;
    const { data: projectDetail } = useQuotationProject(
        projectId ?? "",
        !!projectId
    );
    const clientId = projectDetail?.client?.id;
    const { data: client, isLoading: isClientLoading } = useClient(
        clientId ?? "",
        !!clientId
    );
    const selectedServices = useMemo(() => services || [], [services]);
    const totalExternalCosts = watch("totalExternalCosts", 0) as number;
    const hasClientSelection = Boolean(clientId);

    const clientFieldPlaceholder = useMemo(() => {
        if (!hasClientSelection) {
            return "Select a project to load client info";
        }

        if (isClientLoading) {
            return "Fetching client info...";
        }

        return "Enter value";
    }, [hasClientSelection, isClientLoading]);

    const primaryContact = useMemo(
        () => client?.clientContacts?.find((c) => c.isPrimary),
        [client]
    );

    // Calculate costs
    const minimumCost = useMemo(
        () =>
            selectedServices.reduce(
                (acc, s) => acc + Number(s.baseCost || 0),
                0
            ),
        [selectedServices]
    );

    const suggestedCost = useMemo(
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
    const minimumTotal = minimumCost + totalExternalCosts;
    const suggestedTotal = suggestedCost + totalExternalCosts;
    const agencyTotal = agencyCost + totalExternalCosts;

    // Generate options with prices
    const pricingOptions = useMemo(
        () => [
            {
                value: QUOTATION_PRICING_TYPES.MINIMUM,
                label: `Minimum Cost - S$ ${formatNumber(minimumTotal, true)}`,
            },
            {
                value: QUOTATION_PRICING_TYPES.SUGGESTED,
                label: `Suggested Cost - S$ ${formatNumber(suggestedTotal, true)}`,
            },
            {
                value: QUOTATION_PRICING_TYPES.AGENCY,
                label: `Agency Rate Cost - S$ ${formatNumber(agencyTotal, true)} (Recommended)`,
            },
        ],
        [minimumTotal, agencyTotal, suggestedTotal]
    );

    // Set default value to recommended (agency)
    useEffect(() => {
        const currentValue = watch("pricingType");

        if (!currentValue) {
            setValue("pricingType", QUOTATION_PRICING_TYPES.AGENCY);
        }
    }, [setValue, watch]);

    // Pre-fill client form fields from DB data
    useEffect(() => {
        if (client) {
            setValue("clientOrganizationName", client.organizationName ?? "");
            setValue("clientPhone", client.phone ?? "");
            setValue("clientWebsite", client.website ?? "");
            setValue("clientAddress", client.address ?? "");
            setValue("clientPrimaryContact", primaryContact?.name ?? "");
            setValue("clientContacts", client.clientContacts ?? []);
        }
    }, [client, primaryContact, setValue]);

    // Sync project detail to form context for the generate modal
    useEffect(() => {
        if (projectDetail) {
            setValue("project", {
                id: projectDetail.id,
                title: projectDetail.title,
                status: projectDetail.status,
                startDate: projectDetail.startDate,
                endDate: projectDetail.endDate,
                description: null,
            });
        }
    }, [projectDetail, setValue]);

    return (
        <div className="flex w-full flex-col gap-6">
            {/* Client Information */}
            <GlassFormSection
                title="Client Information"
                description="Review and fill in any missing client information for the quotation."
                icon={<User2 className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassInputField
                        name="clientOrganizationName"
                        label="Organization Name"
                        placeholder={clientFieldPlaceholder}
                        register={register}
                        disabled={!hasClientSelection || isClientLoading}
                    />

                    <GlassInputField
                        name="clientPrimaryContact"
                        label="Primary Contact"
                        placeholder={clientFieldPlaceholder}
                        register={register}
                        disabled={!hasClientSelection || isClientLoading}
                    />

                    <GlassInputField
                        name="clientPhone"
                        label="Phone Number"
                        placeholder={clientFieldPlaceholder}
                        register={register}
                        disabled={!hasClientSelection || isClientLoading}
                    />

                    <GlassInputField
                        name="clientWebsite"
                        label="Website"
                        placeholder={clientFieldPlaceholder}
                        register={register}
                        disabled={!hasClientSelection || isClientLoading}
                    />

                    <GlassTextareaField
                        name="clientAddress"
                        label="Address"
                        placeholder={clientFieldPlaceholder}
                        register={register}
                        disabled={!hasClientSelection || isClientLoading}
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
                        defaultValue={projectDetail?.title}
                        disabled
                    />

                    <GlassInputField
                        label="Status"
                        placeholder="Enter status"
                        defaultValue={projectDetail?.status}
                        disabled
                    />

                    {projectDetail?.startDate && (
                        <GlassInputField
                            label="Start Date"
                            placeholder="Enter start date"
                            defaultValue={formatDate(projectDetail?.startDate)}
                            disabled
                        />
                    )}

                    {projectDetail?.endDate && (
                        <GlassInputField
                            label="End Date"
                            placeholder="Enter end date"
                            defaultValue={formatDate(projectDetail?.endDate)}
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
