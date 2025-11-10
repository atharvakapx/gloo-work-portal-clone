"use client";

import { useCreateQuotation } from "@/hooks/quotations/useCreateQuotation";
import type { Client, Project, Service } from "@gloo-work-portal/api-types";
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

type PricingType = "base" | "agency" | "recommended";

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
                clientId,
                projectId,
                services,
                totalExternalCosts,
                pricingType,
                client,
                project,
            } = formData as {
                clientId?: string;
                projectId?: string;
                services?: Service[];
                totalExternalCosts?: number;
                pricingType?: PricingType;
                project?: Project;
                client?: Client;
            };

            console.log({
                clientId,
                projectId,
                services,
                totalExternalCosts,
                pricingType,
                client,
                project,
            });

            if (
                !clientId ||
                !projectId ||
                !pricingType ||
                !project ||
                !client
            ) {
                toast.error("Missing required fields");
                setIsSubmitting(false);
                return;
            }

            const response = await mutateAsync({
                clientId,
                projectId,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            // Calculate pricing based on selected type
            const selectedServices = (services || []) as Service[];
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

            let totalPrice = 0;

            switch (pricingType) {
                case "base":
                    totalPrice = (totalExternalCosts || 0) + baseCost;
                    break;
                case "agency":
                    totalPrice = (totalExternalCosts || 0) + agencyCost;
                    break;
                case "recommended":
                    totalPrice = (totalExternalCosts || 0) + suggestCost;
                    break;
            }

            // Generate PDF
            const pdfDoc = (
                <QuotationPDF
                    client={client}
                    project={project}
                    services={selectedServices}
                    pricingType={pricingType}
                    totalPrice={totalPrice}
                    totalExternalCosts={totalExternalCosts || 0}
                />
            );

            const blob = await pdf(pdfDoc).toBlob();
            const url = URL.createObjectURL(blob);

            // Download PDF
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `quotation-${project.title}-${client.organizationName}-${new Date().toISOString().split("T")[0]}.pdf`;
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

    const clientId = watch("clientId");
    const projectId = watch("projectId");
    const services = watch("services") as Service[] | undefined;

    const isDisabled = useMemo(() => {
        return !clientId || !projectId || !services || services?.length === 0;
    }, [clientId, projectId, services]);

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
