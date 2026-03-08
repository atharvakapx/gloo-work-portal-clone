import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { InvoiceStatusValue } from "@gloo-work-portal/types/db";

export type ProjectInvoice = {
    id: string;
    projectId: string;
    invoiceDate: string;
    amount: string;
    status: InvoiceStatusValue;
    file: { id: string; url: string } | null;
};

export type CashflowInvoice = ProjectInvoice & {
    projectName: string;
    clientId: string;
    clientName: string;
    paidDate: string | null;
};

export type GetAllCashflowInvoicesApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        invoices: CashflowInvoice[];
    }
>;
