"use client";

import { useQuotation } from "@/hooks/quotations/useQuotation";
import { useUpdateQuotation } from "@/hooks/quotations/useUpdateQuotation";
import type { Quotation, Service } from "@gloo-work-portal/api-types";
import { QUOTATION_PRICING_TYPES } from "@gloo-work-portal/constants/db";
import type {
    QuotationPricingTypeValue,
    QuotationStatusValue,
} from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { pdf } from "@react-pdf/renderer";
import { Download, Edit, Eye, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { GlassDialogContent } from "../ui/glass";
import { ExternalCosts } from "./external-costs";
import { QuotationForm } from "./quotation-form";
import { QuotationPDF } from "./quotation-pdf";
import { ServicesSection } from "./services-section";
import { TotalCosts } from "./total-costs";

type Props = {
    quotation: Quotation;
};

export function UpdateQuotation({ quotation }: Props) {
    const [editOpen, setEditOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { mutateAsync } = useUpdateQuotation();
    const { data: fullQuotation, isLoading: isLoadingQuotation } = useQuotation(
        quotation.id
    );

    const methods = useForm({
        defaultValues: {
            projectId: quotation.project.id,
            project: {
                ...quotation.project,
                client: quotation.client,
            } as any,
            client: quotation.client as any,
            services: [] as Service[],
            externalCost: 0,
            agencyMargin: 0,
            totalExternalCosts: 0,
            pricingType: quotation.pricingType,
            status: quotation.status,
        },
    });

    // Pre-populate form when quotation data is loaded
    useEffect(() => {
        if (fullQuotation && editOpen) {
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
                } as any,
                client: fullQuotation.client as any,
                services: (fullQuotation.services || []) as Service[],
                externalCost,
                agencyMargin: agencyMarginPercentage,
                totalExternalCosts: fullQuotation.totalExternalCosts
                    ? Number(fullQuotation.totalExternalCosts)
                    : 0,
                pricingType: fullQuotation.pricingType,
                status: fullQuotation.status,
            } as any);
        }
    }, [fullQuotation, editOpen, methods]);

    const handleDownload = async () => {
        const toast = new ToastNotification("download-quotation");

        try {
            toast.loading("Generating PDF...");

            const quotationData = fullQuotation || quotation;

            // Generate PDF
            const pdfDoc = (
                <QuotationPDF
                    client={quotationData.client as any}
                    project={quotationData.project as any}
                    services={(quotationData.services || []) as Service[]}
                    pricingType={quotationData.pricingType}
                    totalPrice={Number(quotationData.totalCost || 0)}
                    totalExternalCosts={Number(
                        quotationData.totalExternalCosts || 0
                    )}
                />
            );

            const blob = await pdf(pdfDoc).toBlob();
            const url = URL.createObjectURL(blob);

            // Download PDF
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `quotation-${quotationData.project.title || "untitled"}-${quotationData.client.organizationName || "client"}-${new Date().toISOString().split("T")[0]}.pdf`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            URL.revokeObjectURL(url);

            toast.success("PDF downloaded successfully!");
        } catch (error) {
            toast.error("Failed to download PDF", {
                description: getErrorMessage(error),
            });
        }
    };

    const onSubmit = async () => {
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
                id: quotation.id,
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
            setEditOpen(false);
        } catch (error) {
            toast.error("Failed to update quotation", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const modalTitle = useMemo(() => {
        return `Update Quotation - ${quotation.project.title} - ${quotation.client.organizationName || "N/A"}`;
    }, [quotation]);

    return (
        <>
            <div onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                            <Link
                                href={`/dashboard/quotations/${quotation.id}`}
                            >
                                <Eye className="h-4 w-4" />
                                View
                            </Link>
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem
                            onSelect={(e) => {
                                e.preventDefault();
                                setEditOpen(true);
                            }}
                        >
                            <Edit className="h-4 w-4" />
                            Edit
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            onSelect={(e) => {
                                e.preventDefault();
                                handleDownload();
                            }}
                        >
                            <Download className="h-4 w-4" />
                            Download
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                {editOpen && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title={modalTitle}
                            icon={<Edit className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setEditOpen(false)}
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
                                    <QuotationForm />
                                    <ServicesSection />
                                    <ExternalCosts />
                                    <TotalCosts />
                                </div>
                            )}
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </>
    );
}
