"use client";

import { getQuotation } from "@/hooks/quotations/useQuotation";
import type { Service } from "@gloo-work-portal/api-types";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { pdf } from "@react-pdf/renderer";
import { QuotationPDF } from "./quotation-pdf";

type Props = {
    quotationId: string;
};

export async function downloadQuotationPDF({ quotationId }: Props) {
    const toast = new ToastNotification("download-quotation");

    try {
        toast.loading("Fetching quotation data...");

        // Fetch full quotation data from backend
        const quotationData = await getQuotation(quotationId);

        if (!quotationData) {
            throw new Error("Quotation not found");
        }

        toast.loading("Generating PDF...");

        // Generate PDF
        const pdfDoc = (
            <QuotationPDF
                client={quotationData.client}
                project={quotationData.project}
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
}
