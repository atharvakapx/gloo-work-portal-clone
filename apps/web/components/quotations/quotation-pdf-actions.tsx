"use client";

import type {
    Client,
    Project,
    Quotation,
    Service,
} from "@gloo-work-portal/api-types";
import type { QuotationPricingTypeValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { pdf, PDFViewer } from "@react-pdf/renderer";
import { Download, Eye } from "lucide-react";
import { useState } from "react";
import { QuotationPDF } from "./quotation-pdf";

type QuotationPDFActionsProps = {
    client: Quotation["client"];
    project: Quotation["project"];
    services: Quotation["services"];
    pricingType: QuotationPricingTypeValue;
    totalPrice: number;
    totalExternalCosts: number;
};

export function QuotationPDFActions({
    client,
    project,
    services,
    pricingType,
    totalPrice,
    totalExternalCosts,
}: QuotationPDFActionsProps) {
    const [previewOpen, setPreviewOpen] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);

    const handleDownload = async () => {
        const toast = new ToastNotification("download-quotation");

        try {
            setIsDownloading(true);
            toast.loading("Generating PDF...");

            // Generate PDF
            const pdfDoc = (
                <QuotationPDF
                    client={client as Client}
                    project={project as Project}
                    services={(services || []) as Service[]}
                    pricingType={pricingType}
                    totalPrice={totalPrice}
                    totalExternalCosts={totalExternalCosts}
                />
            );

            const blob = await pdf(pdfDoc).toBlob();
            const url = URL.createObjectURL(blob);

            // Download PDF
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `quotation-${project.title || "untitled"}-${client.organizationName || "client"}-${new Date().toISOString().split("T")[0]}.pdf`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            URL.revokeObjectURL(url);

            toast.success("PDF downloaded successfully!");
        } catch (error) {
            toast.error("Failed to download PDF", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="flex flex-wrap gap-4">
            <Button
                onClick={() => setPreviewOpen(true)}
                variant="outline"
                className="flex items-center gap-2"
            >
                <Eye size={16} />
                Preview PDF
            </Button>

            <Button
                onClick={handleDownload}
                disabled={isDownloading}
                className="flex items-center gap-2"
            >
                <Download size={16} />
                {isDownloading ? "Downloading..." : "Download PDF"}
            </Button>

            {/* Preview Dialog */}
            <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                <DialogContent className="max-h-[90vh] max-w-[90vw] overflow-hidden">
                    <DialogHeader>
                        <DialogTitle>Quotation Preview</DialogTitle>
                    </DialogHeader>
                    <div className="h-[75vh] w-full">
                        <PDFViewer width="100%" height="100%">
                            <QuotationPDF
                                client={client as Client}
                                project={project as Project}
                                services={(services || []) as Service[]}
                                pricingType={pricingType}
                                totalPrice={totalPrice}
                                totalExternalCosts={totalExternalCosts}
                            />
                        </PDFViewer>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
