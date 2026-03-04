import type { InvoiceStatusValue } from "@gloo-work-portal/types/db";

export type ProjectInvoice = {
    id: string;
    projectId: string;
    invoiceDate: string;
    amount: string;
    status: InvoiceStatusValue;
    file: { id: string; url: string } | null;
};
