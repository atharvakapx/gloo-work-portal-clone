"use client";

import { useCreateQuotation } from "@/hooks/quotations/useCreateQuotation";
import type { Service } from "@gloo-work-portal/api-types";
import {
    QUOTATION_PRICING_TYPES,
    QUOTATION_STATUS,
} from "@gloo-work-portal/constants/db";
import type {
    ProjectStatusValue,
    QuotationPricingTypeValue,
} from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { pdf } from "@react-pdf/renderer";
import { FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { useFormContext } from "react-hook-form";
import { GlassDialogContent } from "../ui/glass";
import { QuotationForm } from "./quotation-form";
import { QuotationPDF } from "./quotation-pdf";

type Props = React.ComponentProps<"div">;

export function GenerateModal({ className, ...props }: Props) {
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { getValues, reset, watch } = useFormContext();
    const { mutateAsync } = useCreateQuotation();

    async function onSubmit() {
        const toast = new ToastNotification("create-quotation");

        try {
            setIsSubmitting(true);
            toast.loading("Creating quotation");

            const formData = getValues();

            const {
                projectId,
                services,
                totalExternalCosts,
                externalCost,
                agencyMargin,
                pricingType,
                project,
                clientOrganizationName,
                clientAddress,
                clientPhone,
                clientWebsite,
                clientPrimaryContact,
                clientContacts,
            } = formData as {
                projectId?: string;
                services?: Service[];
                totalExternalCosts?: number;
                externalCost?: number;
                agencyMargin?: number;
                pricingType?: QuotationPricingTypeValue;
                project?: {
                    title: string;
                    description: string | null;
                    startDate: string;
                    endDate: string | null;
                    status: ProjectStatusValue;
                };
                clientOrganizationName?: string;
                clientAddress?: string;
                clientPhone?: string;
                clientWebsite?: string;
                clientPrimaryContact?: string;
                clientContacts?: {
                    name: string;
                    email: string;
                    isPrimary: boolean;
                    clientId: string;
                }[];
            };

            if (
                !projectId ||
                !pricingType ||
                !project ||
                !services ||
                services.length === 0
            ) {
                toast.error("Missing required fields");
                setIsSubmitting(false);
                return;
            }

            // Build client object from form fields
            const client = {
                organizationName: clientOrganizationName || "",
                address: clientAddress || "",
                phone: clientPhone || "",
                website: clientWebsite || "",
                clientContacts: clientContacts?.length
                    ? clientContacts
                    : clientPrimaryContact
                      ? [
                            {
                                name: clientPrimaryContact,
                                email: "",
                                isPrimary: true,
                                clientId: "",
                            },
                        ]
                      : [],
            };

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

            // Prepare data according to Zod schema
            const quotationData = {
                projectId,
                services: selectedServices.map((service) => ({
                    serviceId: service.id,
                })),
                totalCost,
                totalExternalCosts: totalExternalCosts || undefined,
                externalCost: externalCost || undefined,
                agencyMarginPercentage: agencyMargin || undefined,
                pricingType,
                status: QUOTATION_STATUS.PENDING,
            };

            const response = await mutateAsync(quotationData);

            if (!response.success) {
                throw new Error(response.message);
            }

            // Generate PDF
            const pdfDoc = (
                <QuotationPDF
                    client={client}
                    project={project}
                    services={selectedServices}
                    pricingType={pricingType}
                    totalPrice={totalCost}
                    totalExternalCosts={totalExternalCosts || 0}
                />
            );

            const blob = await pdf(pdfDoc).toBlob();
            const url = URL.createObjectURL(blob);

            // Download PDF
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `quotation-${project.title}-${client.organizationName || "client"}-${new Date().toISOString().split("T")[0]}.pdf`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            URL.revokeObjectURL(url);

            setOpen(false);

            toast.success("Quotation created successfully!");
            reset();
        } catch (error) {
            toast.error("Failed to create quotation", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    const projectId = watch("projectId");
    const services = watch("services") as Service[] | undefined;

    const isDisabled = useMemo(() => {
        return !projectId || !services || services?.length === 0;
    }, [projectId, services]);

    return (
        <div className={cn("flex w-full", className)} {...props}>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button
                        type="button"
                        disabled={isDisabled}
                        className="w-full"
                    >
                        Export Quotation
                    </Button>
                </DialogTrigger>

                {open && (
                    <GlassDialogContent
                        title="Generate Quotation"
                        icon={<FileText className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={onSubmit}
                        submitText="Generate Quotation"
                        isSubmitting={isSubmitting}
                    >
                        <QuotationForm />
                    </GlassDialogContent>
                )}
            </Dialog>
        </div>
    );
}
