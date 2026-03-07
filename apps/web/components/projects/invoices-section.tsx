"use client";

import { GlassCard } from "@/components/ui/glass";
import { useFileDownloader } from "@/hooks/useFileDownloader";
import type { Project } from "@gloo-work-portal/api-types";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    Calendar,
    CheckCircle,
    Clock,
    Download,
    FileText,
    Receipt,
    XCircle,
} from "lucide-react";

export function InvoicesSection({ project }: { project: Project }) {
    const invoices = project.invoices || [];

    // Calculate statistics
    const totalAmount = invoices.reduce(
        (sum, inv) => sum + Number(inv.amount || 0),
        0
    );

    const paidInvoices = invoices.filter((inv) => inv.status === "paid");
    const paidCount = paidInvoices.length;
    const paidAmount = paidInvoices.reduce(
        (sum, inv) => sum + Number(inv.amount || 0),
        0
    );

    const unpaidCount = invoices.length - paidCount;
    const remainingAmount = totalAmount - paidAmount;

    return (
        <div className="bg-card border-border space-y-8 rounded-xl border p-6 shadow-sm">
            {/* title */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-foreground mb-2 flex items-center gap-2 text-2xl font-bold">
                        <Receipt size={24} className="text-primary" />
                        Project Invoices
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        View all invoices, track payments, and download invoice
                        files
                    </p>
                </div>
            </div>

            {/* Overview Stats */}
            {invoices.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <GlassCard className="p-4">
                        <div className="text-muted-foreground mb-1 text-xs font-medium uppercase">
                            Total Invoices
                        </div>
                        <div className="text-foreground text-2xl font-bold">
                            {invoices.length}
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4">
                        <div className="text-muted-foreground mb-1 text-xs font-medium uppercase">
                            Total Amount
                        </div>
                        <div className="text-foreground text-2xl font-bold">
                            S${formatNumber(totalAmount)}
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4">
                        <div className="text-muted-foreground mb-1 flex items-center gap-1 text-xs font-medium uppercase">
                            <CheckCircle size={12} className="text-green-500" />
                            Paid ({paidCount})
                        </div>
                        <div className="text-2xl font-bold text-green-500">
                            S${formatNumber(paidAmount)}
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4">
                        <div className="text-muted-foreground mb-1 flex items-center gap-1 text-xs font-medium uppercase">
                            <XCircle size={12} className="text-orange-500" />
                            Remaining ({unpaidCount})
                        </div>
                        <div className="text-2xl font-bold text-orange-500">
                            S${formatNumber(remainingAmount)}
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Invoices List */}
            <div className="space-y-4">
                {invoices.length > 0 ? (
                    invoices.map((invoice) => (
                        <InvoiceCard
                            key={invoice.id}
                            invoice={invoice}
                            projectTitle={project.title}
                        />
                    ))
                ) : (
                    <div className="bg-muted border-border text-muted-foreground rounded-xl border p-6 text-center">
                        No invoices found for this project.
                    </div>
                )}
            </div>
        </div>
    );
}

function InvoiceCard({
    invoice,
    projectTitle,
}: {
    invoice: import("@gloo-work-portal/api-types").ProjectInvoice;
    projectTitle: string;
}) {
    const { downloadFile } = useFileDownloader();

    const handleDownload = () => {
        if (invoice.file?.url) {
            const filename = `${projectTitle}-${invoice.file.id}`;
            downloadFile(invoice.file.url, filename);
        }
    };

    return (
        <div className="bg-card border-border rounded-xl border p-6 shadow-sm">
            <div className="mb-4 flex items-start justify-between">
                <div className="flex-1">
                    <div className="mb-3 flex items-center gap-3">
                        <InvoiceStatusBadge status={invoice.status} />
                    </div>

                    <div className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
                        <DetailItem
                            icon={
                                <Calendar
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                            }
                            label="Invoice Date"
                            value={formatDate(invoice.invoiceDate)}
                        />
                        <DetailItem
                            icon={
                                <Receipt
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                            }
                            label="Amount"
                            value={`S$${formatNumber(invoice.amount)}`}
                        />
                    </div>
                </div>
            </div>

            {/* File Download Section */}
            {invoice.file?.url ? (
                <div className="border-border mt-4 border-t pt-4">
                    <button
                        onClick={handleDownload}
                        className="text-primary hover:text-primary/80 inline-flex cursor-pointer items-center gap-2 font-medium transition-colors"
                    >
                        <Download size={16} />
                        <span>Download Invoice File</span>
                    </button>
                </div>
            ) : (
                <div className="border-border mt-4 border-t pt-4">
                    <p className="text-muted-foreground flex items-center gap-2 text-sm italic">
                        <FileText size={16} />
                        No file attached to this invoice.
                    </p>
                </div>
            )}
        </div>
    );
}

function getStatusStyles(status: string) {
    switch (status) {
        case "paid":
            return {
                className:
                    "border border-green-500/40 bg-green-500/20 text-green-500",
                icon: <CheckCircle size={12} />,
            };
        case "invoiced":
            return {
                className:
                    "border border-blue-500/40 bg-blue-500/20 text-blue-500",
                icon: <Receipt size={12} />,
            };
        case "hold":
            return {
                className:
                    "border border-yellow-500/40 bg-yellow-500/20 text-yellow-500",
                icon: <Clock size={12} />,
            };
        default:
            return {
                className:
                    "border border-orange-500/40 bg-orange-500/20 text-orange-500",
                icon: <XCircle size={12} />,
            };
    }
}

function InvoiceStatusBadge({ status }: { status: string }) {
    const styles = getStatusStyles(status);
    return (
        <div
            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${styles.className}`}
        >
            {styles.icon}
            <span>{Capitalize(status)}</span>
        </div>
    );
}

function DetailItem({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string | null;
}) {
    return (
        <div className="flex items-center gap-2">
            {icon}

            <span className="text-muted-foreground">
                {label}:{" "}
                <span className="text-foreground break-words font-medium">
                    {value ?? "N/A"}
                </span>
            </span>
        </div>
    );
}
