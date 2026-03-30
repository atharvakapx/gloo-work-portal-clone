"use client";

import { useQuotation } from "@/hooks/quotations/useQuotation";
import { useUpdateQuotation } from "@/hooks/quotations/useUpdateQuotation";
import type { Quotation, Service } from "@gloo-work-portal/api-types";
import { QUOTATION_PRICING_TYPES } from "@gloo-work-portal/constants/db";
import type {
    QuotationPricingTypeValue,
    QuotationStatusValue,
} from "@gloo-work-portal/types/db";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { formatNumber, getErrorMessage } from "@gloo-work-portal/utils/general";
import { DollarSign, Edit } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import {
    GlassDialogContent,
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
} from "../ui/glass";
import { ExternalCosts } from "./external-costs";
import { ServicesSection } from "./services-section";
import { TotalCosts } from "./total-costs";

type Props = {
    open: boolean;
    defaultData: Quotation;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UpdateQuotation({
    defaultData,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { mutateAsync } = useUpdateQuotation();

    const { data: fullQuotation, isLoading: isLoadingQuotation } = useQuotation(
        defaultData.id
    );

    const methods = useForm({
        defaultValues: {
            projectId: defaultData.project.id,
            project: {
                ...defaultData.project,
                client: defaultData.client,
            },
            client: defaultData.client,
            services: [] as Service[],
            externalCost: 0,
            agencyMargin: 0,
            totalExternalCosts: 0,
            pricingType: defaultData.pricingType,
            status: defaultData.status,
        },
    });

    // Pre-populate form when quotation data is loaded
    useEffect(() => {
        if (fullQuotation && open) {
            const externalCost = fullQuotation.externalCost
                ? Number(fullQuotation.externalCost)
                : 0;
            const agencyMarginPercentage = fullQuotation.agencyMarginPercentage
                ? Number(fullQuotation.agencyMarginPercentage)
                : 0;

            methods.reset({
                projectId: fullQuotation.project.id,
                project: {
                    ...fullQuotation.project,
                    client: fullQuotation.client,
                },
                client: fullQuotation.client,
                services: (fullQuotation.services || []) as Service[],
                externalCost,
                agencyMargin: agencyMarginPercentage,
                totalExternalCosts: fullQuotation.totalExternalCosts
                    ? Number(fullQuotation.totalExternalCosts)
                    : 0,
                pricingType: fullQuotation.pricingType,
                status: fullQuotation.status,
            });
        }
    }, [fullQuotation, open, methods]);

    async function onSubmit() {
        const toast = new ToastNotification("update-quotation");

        try {
            setIsSubmitting(true);
            toast.loading("Updating quotation");

            const formData = methods.getValues();
            const {
                services,
                totalExternalCosts,
                externalCost,
                agencyMargin,
                pricingType,
                status,
            } = formData as {
                services?: Service[];
                totalExternalCosts?: number;
                externalCost?: number;
                agencyMargin?: number;
                pricingType?: QuotationPricingTypeValue;
                status?: string;
            };

            if (!services || services.length === 0) {
                toast.error("At least one service is required");
                setIsSubmitting(false);
                return;
            }

            if (!pricingType) {
                toast.error("Pricing type is required");
                setIsSubmitting(false);
                return;
            }

            // Calculate pricing based on selected type
            const selectedServices = services as Service[];
            const minimumCost = selectedServices.reduce(
                (acc, s) => acc + Number(s.baseCost || 0),
                0
            );
            const suggestedCost = selectedServices.reduce(
                (acc, s) => acc + Number(s.suggestedCost || 0),
                0
            );
            const agencyCost = selectedServices.reduce(
                (acc, s) => acc + Number(s.agencyCost || 0),
                0
            );

            let totalCost = 0;

            switch (pricingType) {
                case QUOTATION_PRICING_TYPES.MINIMUM:
                    totalCost = (totalExternalCosts || 0) + minimumCost;
                    break;
                case QUOTATION_PRICING_TYPES.AGENCY:
                    totalCost = (totalExternalCosts || 0) + agencyCost;
                    break;
                case QUOTATION_PRICING_TYPES.SUGGESTED:
                    totalCost = (totalExternalCosts || 0) + suggestedCost;
                    break;
            }

            const response = await mutateAsync({
                id: defaultData.id,
                services: selectedServices.map((service) => ({
                    serviceId: service.id,
                })),
                totalCost,
                totalExternalCosts: totalExternalCosts || undefined,
                externalCost: externalCost || undefined,
                agencyMarginPercentage: agencyMargin || undefined,
                pricingType,
                status: status as QuotationStatusValue,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Quotation updated successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update quotation", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    const modalTitle = useMemo(() => {
        return `Update Quotation - ${defaultData.project.title} - ${defaultData.client.organizationName || "N/A"}`;
    }, [defaultData]);

    // Watch form values for pricing options - using useWatch to properly track changes
    const watchedServices = useWatch({
        control: methods.control,
        name: "services",
        defaultValue: [],
    }) as Service[];

    const watchedTotalExternalCosts = useWatch({
        control: methods.control,
        name: "totalExternalCosts",
        defaultValue: 0,
    }) as number;

    // Calculate pricing options
    const pricingOptions = useMemo(() => {
        const services = watchedServices || [];
        const totalExternalCosts = watchedTotalExternalCosts || 0;

        const minimumCost = services.reduce(
            (acc: number, s: Service) => acc + Number(s.baseCost || 0),
            0
        );
        const suggestedCost = services.reduce(
            (acc: number, s: Service) => acc + Number(s.suggestedCost || 0),
            0
        );
        const agencyCost = services.reduce(
            (acc: number, s: Service) => acc + Number(s.agencyCost || 0),
            0
        );

        const minimumTotal = minimumCost + totalExternalCosts;
        const suggestedTotal = suggestedCost + totalExternalCosts;
        const agencyTotal = agencyCost + totalExternalCosts;

        return [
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
        ];
    }, [watchedServices, watchedTotalExternalCosts]);

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <GlassDialogContent
                        title={modalTitle}
                        icon={<Edit className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting || isLoadingQuotation}
                    >
                        {isLoadingQuotation ? (
                            <div className="flex h-64 items-center justify-center">
                                <p>Loading quotation data...</p>
                            </div>
                        ) : (
                            <div className="flex w-full flex-col gap-6">
                                {/* Simple Client and Project Info */}
                                <GlassFormSection
                                    title="Quotation Details"
                                    description="Client and project information for this quotation."
                                    icon={<Edit className="size-5" />}
                                >
                                    <div className="grid grid-cols-2 gap-6">
                                        <GlassInputField
                                            label="Client Name"
                                            value={
                                                fullQuotation?.client
                                                    .organizationName || "N/A"
                                            }
                                            disabled
                                        />
                                        <GlassInputField
                                            label="Project Name"
                                            value={
                                                fullQuotation?.project.title ||
                                                "N/A"
                                            }
                                            disabled
                                        />
                                    </div>
                                </GlassFormSection>

                                {/* Pricing Type */}
                                <GlassFormSection
                                    title="Pricing Information"
                                    description="Select the pricing type for the quotation."
                                    icon={<DollarSign className="size-5" />}
                                >
                                    <GlassSelectField
                                        name="pricingType"
                                        label="Pricing Type"
                                        control={methods.control}
                                        options={pricingOptions}
                                        placeholder="Select pricing type"
                                        required
                                        className="w-full"
                                        error={
                                            methods.formState.errors.pricingType
                                                ?.message
                                        }
                                    />
                                </GlassFormSection>

                                {/* Services Section with max height */}
                                <div className="flex w-full flex-col gap-4">
                                    <h3 className="text-lg font-semibold">
                                        Services
                                    </h3>
                                    <div className="max-h-96 overflow-y-auto">
                                        <ServicesSection />
                                    </div>
                                </div>

                                <ExternalCosts />
                                <TotalCosts />
                            </div>
                        )}
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
