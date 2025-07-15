"use client";

import { Separator } from "@gloo-work-portal/ui/components/separator";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import {
    Building,
    Calendar,
    CheckCircle,
    DollarSign,
    Download,
    Eye,
    FileText,
    Receipt,
    Tag,
    TrendingUp,
    User,
    XCircle,
} from "lucide-react";
import type React from "react";

const data = {
    submittedBy: "Himanshu",
    type: "project",
    paymentDate: new Date(),
    projectId: "project-999",
    description: "Travel expenses for site visit",
    items: [
        {
            description: "Uber to project site",
            amount: 75.2,
            includeGst: true,
            fileId: "file-5",
        },
        {
            description: "Uber to project site",
            amount: 75.2,
            includeGst: true,
            fileId: "file-5",
        },
        {
            description: "Uber to project site",
            amount: 75.2,
            includeGst: true,
            fileId: "file-5",
        },
    ],
};

// const calculateItemTotal = (item) => {
//     const baseAmount = item.amount;
//     const gstAmount = item.includeGst ? baseAmount * 0.18 : 0;
//     return baseAmount + gstAmount;
// };

// const calculateGrandTotal = () => {
//     return parseFloat(
//         data.items
//             .reduce((total, item) => total + calculateItemTotal(item), 0)
//             .toFixed(2)
//     );
// };

const calculateTotalGst = () => {
    return parseFloat(
        data.items
            .reduce((total, item) => {
                return total + (item.includeGst ? item.amount * 0.18 : 0);
            }, 0)
            .toFixed(2)
    );
};

const getSubtotal = () => {
    // Subtotal as seen in the image: 75.2 + 150 + 45.5 = 270.7
    return parseFloat(
        data.items.reduce((total, item) => total + item.amount, 0).toFixed(2)
    );
};

const getGstItemsCount = () => {
    return data.items.filter((item) => item.includeGst).length;
};

function OverviewInfoCard({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="border-border bg-primary/5 rounded-xl border p-3 shadow-sm">
            <p className="text-muted-foreground mb-1 flex items-center gap-1 text-xs font-medium uppercase tracking-wide">
                {icon} {label}
            </p>
            <p className="text-foreground text-base font-semibold">{value}</p>
        </div>
    );
}

function SummaryItem({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="text-muted-foreground">{icon}</div>
                <span className="text-muted-foreground text-sm">{label}</span>
            </div>
            <span className="text-foreground font-medium">{value}</span>
        </div>
    );
}

export function ExpenseDetails() {
    return (
        <div className="mx-auto w-full max-w-6xl space-y-10 p-8">
            {/* Main Header Section (Top, centered) */}
            <div className="mb-10 text-center">
                <div className="bg-muted border-border text-muted-foreground mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl border shadow-sm">
                    <Receipt size={32} />
                </div>

                <h1 className="text-foreground mb-2 text-4xl font-bold">
                    Expense Report
                </h1>

                <p className="text-muted-foreground text-lg">
                    Submitted by <strong>{data.submittedBy}</strong> on{" "}
                    {formatDate(data.paymentDate)}
                </p>
            </div>

            {/* Main Content Grid */}
            <div className="grid gap-8 lg:grid-cols-3">
                {/* Left Column - Expense Overview & Expense Items */}
                <div className="space-y-8 lg:col-span-2">
                    {/* Expense Overview Card */}
                    <div className="bg-card border-border rounded-2xl border p-6 shadow-sm">
                        <div className="mb-6 flex items-center gap-3">
                            <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                <FileText size={20} />
                            </div>
                            <h2 className="text-foreground text-xl font-semibold">
                                Expense Overview
                            </h2>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            {/* Note: Using specific Tailwind colors from image for these cards */}
                            <OverviewInfoCard
                                icon={<User size={14} />}
                                label="Submitted By"
                                value={data.submittedBy}
                            />

                            <OverviewInfoCard
                                icon={<Calendar size={14} />}
                                label="Payment Date"
                                value={formatDate(data.paymentDate)}
                            />
                            <OverviewInfoCard
                                icon={<Tag size={14} />}
                                label="Type"
                                value={
                                    data.type.charAt(0).toUpperCase() +
                                    data.type.slice(1)
                                }
                            />
                            {data.projectId && (
                                <OverviewInfoCard
                                    icon={<Building size={14} />}
                                    label="Project ID"
                                    value={data.projectId}
                                />
                            )}
                        </div>
                        {data.description && (
                            <>
                                <Separator className="my-6" />
                                <div>
                                    <h3 className="text-foreground mb-3 text-sm font-medium uppercase tracking-wide">
                                        Description
                                    </h3>
                                    <p className="text-muted-foreground text-base leading-relaxed">
                                        {data.description}
                                    </p>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Expense Items Card */}
                    <div className="bg-card border-border rounded-2xl border shadow-sm">
                        <div className="border-border border-b p-6">
                            <div className="flex items-center gap-3">
                                <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                    <Receipt size={20} />
                                </div>
                                <div>
                                    <h2 className="text-foreground text-xl font-semibold">
                                        Expense Items
                                    </h2>
                                    <p className="text-muted-foreground text-sm">
                                        {data.items.length} items submitted
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                {data.items.map((item, index) => (
                                    <div
                                        key={index}
                                        className="hover:bg-accent/30 border-border group flex items-center justify-between rounded-xl border p-4 shadow-sm transition-all duration-200"
                                    >
                                        <div className="flex-1 pr-4">
                                            <h4 className="text-foreground mb-1 font-medium">
                                                {item.description}
                                            </h4>
                                            <div className="flex items-center gap-2 text-sm">
                                                <span className="text-muted-foreground">
                                                    {formatNumber(item.amount)}
                                                </span>
                                                {item.includeGst ? (
                                                    <span className="flex items-center gap-1 font-medium text-green-600">
                                                        <CheckCircle
                                                            size={12}
                                                        />{" "}
                                                        GST
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1 font-medium text-red-600">
                                                        <XCircle size={12} /> No
                                                        GST
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="text-right">
                                                <p className="text-foreground text-lg font-semibold">
                                                    {formatNumber("9999")}
                                                    {/* {formatNumber(
                                                        calculateItemTotal(item)
                                                    )} */}
                                                </p>
                                                {item.includeGst && (
                                                    <p className="text-muted-foreground mt-1 text-xs">
                                                        +
                                                        {formatNumber(
                                                            item.amount * 0.18
                                                        )}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex gap-2">
                                                <button className="bg-primary/10 text-primary hover:bg-primary/20 flex size-8 items-center justify-center rounded-lg transition-all">
                                                    <Eye size={14} />
                                                </button>
                                                <button className="bg-secondary text-secondary-foreground hover:bg-secondary/80 flex size-8 items-center justify-center rounded-lg transition-all">
                                                    <Download size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column - Total Amount, Summary & Actions */}
                <div className="space-y-8 lg:col-span-1">
                    {/* Total Amount Card */}
                    <div className="from-primary/10 to-primary/5 border-border rounded-2xl border bg-gradient-to-br p-6 text-center shadow-sm">
                        <div className="bg-primary/10 mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl">
                            <DollarSign size={24} className="text-primary" />
                        </div>
                        <h3 className="text-foreground mb-2 text-2xl font-bold">
                            Total Amount
                        </h3>
                        <p className="text-primary mb-4 text-4xl font-bold">
                            {formatNumber("9999")}
                            {/* calculateGrandTotal() */}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            Including all applicable taxes
                        </p>
                    </div>

                    {/* Summary Card */}
                    <div className="bg-card border-border rounded-2xl border p-6 shadow-sm">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                <TrendingUp size={20} />
                            </div>
                            <h3 className="text-foreground text-xl font-semibold">
                                Summary
                            </h3>
                        </div>
                        <div className="space-y-4">
                            <SummaryItem
                                label="Total Items"
                                value={data.items.length.toString()}
                                icon={<Receipt size={16} />}
                            />
                            <SummaryItem
                                label="Subtotal"
                                value={formatNumber(getSubtotal())}
                                icon={<DollarSign size={16} />}
                            />
                            <SummaryItem
                                label="GST Items"
                                value={`${getGstItemsCount()}/${data.items.length}`}
                                icon={<CheckCircle size={16} />}
                            />
                            <SummaryItem
                                label="GST Amount"
                                value={formatNumber(calculateTotalGst())}
                                icon={<FileText size={16} />}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
