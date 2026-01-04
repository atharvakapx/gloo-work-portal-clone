export type ProjectInvoice = {
    id: string;
    projectId: string;
    invoiceDate: string;
    amount: string;
    isPaid: boolean;
    file: { id: string; url: string } | null;
};
