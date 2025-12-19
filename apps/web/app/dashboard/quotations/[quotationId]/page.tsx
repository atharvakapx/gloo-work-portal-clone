"use client";

import { QuotationDetails } from "@/components/quotations/quotation-details";

export default function QuotationDetailsPage() {
    return (
        <div className="flex max-h-full w-full flex-col justify-center overflow-auto">
            <QuotationDetails />
        </div>
    );
}
