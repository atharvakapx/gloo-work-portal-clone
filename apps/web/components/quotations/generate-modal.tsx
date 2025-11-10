"use client";

import { getClient } from "@/hooks/clients/useClient";
import { getProject } from "@/hooks/projects/useProject";
import type { Service } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { pdf } from "@react-pdf/renderer";
import { FileText } from "lucide-react";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { GlassDialogContent } from "../ui/glass";
import { QuotationForm } from "./quotation-form";
import { QuotationPDF } from "./quotation-pdf";

type PricingType = "base" | "agency" | "recommended";

type Props = React.ComponentProps<"div">;

export function GenerateModal({ className, ...props }: Props) {
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { getValues } = useFormContext();

    async function onSubmit() {
        setIsSubmitting(true);
        try {
            const formData = getValues();
            const {
                clientId,
                projectId,
                services,
                totalExternalCosts,
                pricingType,
            } = formData as {
                clientId?: string;
                projectId?: string;
                services?: Service[];
                totalExternalCosts?: number;
                pricingType?: PricingType;
            };

            if (!clientId || !projectId || !pricingType) {
                // TODO: Show error toast
                console.error("Missing required fields");
                setIsSubmitting(false);
                return;
            }

            // TODO: Add backend logic here to save quotation
            // - Create quotation record in database
            // - Link client, project, services, pricing type
            // - Store external costs and margins
            // - Generate quotation number/ID

            // Fetch client and project data
            const [client, project] = await Promise.all([
                getClient(clientId),
                getProject(projectId),
            ]);

            if (!client || !project) {
                console.error("Failed to fetch client or project data");
                setIsSubmitting(false);
                return;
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
            anchor.download = `quotation-${project.title}-${new Date().toISOString().split("T")[0]}.pdf`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            URL.revokeObjectURL(url);

            setOpen(false);
        } catch (error) {
            console.error("Error generating quotation:", error);
            // TODO: Show error toast
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex w-full", className)} {...props}>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button type="button" className="w-full">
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
