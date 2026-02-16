"use client";

import { GlassCard } from "@/components/ui/glass";
import { useProjectExpenses } from "@/hooks/projects/useProjectExpenses";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import type { Expense } from "@gloo-work-portal/api-types";
import { APPS } from "@gloo-work-portal/constants/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Spinner } from "@gloo-work-portal/ui/components/spinner";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import {
    ArrowRight,
    Calendar,
    CheckCircle,
    DollarSign,
    Receipt,
    User,
    XCircle,
} from "lucide-react";
import Link from "next/link";

export function ExpensesSection({ projectId }: { projectId: string }) {
    const { data, isLoading, isError } = useProjectExpenses({ projectId });
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const canAccessExpenses = hasAppAccess({
        user,
        app: APPS.SUBMIT_EXPENSE_FORM,
    });

    if (isLoading) {
        return (
            <div className="bg-card border-border flex items-center justify-center rounded-xl border p-12 shadow-sm">
                <Spinner />
            </div>
        );
    }

    if (isError) {
        return <PageError />;
    }

    const expenses = data?.expenses ?? [];

    // Calculate statistics
    const totalAmount = expenses.reduce(
        (sum, exp) => sum + Number(exp.totalAmount || 0),
        0
    );
    const paidExpenses = expenses.filter((exp) => exp.isPaid);
    const paidAmount = paidExpenses.reduce(
        (sum, exp) => sum + Number(exp.totalAmount || 0),
        0
    );
    const unpaidCount = expenses.length - paidExpenses.length;
    const unpaidAmount = totalAmount - paidAmount;

    return (
        <div className="bg-card border-border space-y-8 rounded-xl border p-6 shadow-sm">
            {/* Title */}
            <div>
                <h2 className="text-foreground mb-2 flex items-center gap-2 text-2xl font-bold">
                    <DollarSign size={24} className="text-primary" />
                    Project Expenses
                </h2>
                <p className="text-muted-foreground text-sm">
                    View all expenses associated with this project
                </p>
            </div>

            {/* Overview Stats */}
            {expenses.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <GlassCard className="p-4">
                        <div className="text-muted-foreground mb-1 text-xs font-medium uppercase">
                            Total Expenses
                        </div>
                        <div className="text-foreground text-2xl font-bold">
                            {expenses.length}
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
                            Paid ({paidExpenses.length})
                        </div>
                        <div className="text-2xl font-bold text-green-500">
                            S${formatNumber(paidAmount)}
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4">
                        <div className="text-muted-foreground mb-1 flex items-center gap-1 text-xs font-medium uppercase">
                            <XCircle size={12} className="text-orange-500" />
                            Unpaid ({unpaidCount})
                        </div>
                        <div className="text-2xl font-bold text-orange-500">
                            S${formatNumber(unpaidAmount)}
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Expenses List */}
            <div className="space-y-4">
                {expenses.length > 0 ? (
                    expenses.map((expense) => (
                        <ExpenseCard
                            key={expense.id}
                            expense={expense}
                            canAccessExpenses={canAccessExpenses}
                        />
                    ))
                ) : (
                    <div className="bg-muted border-border text-muted-foreground rounded-xl border p-6 text-center">
                        No expenses found for this project.
                    </div>
                )}
            </div>
        </div>
    );
}

function ExpenseCard({
    expense,
    canAccessExpenses,
}: {
    expense: Expense;
    canAccessExpenses: boolean;
}) {
    const content = (
        <div className="flex items-start justify-between">
            <div className="flex-1">
                <div className="mb-3 flex items-center gap-3">
                    <div
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                            expense.isPaid
                                ? "border border-green-500/40 bg-green-500/20 text-green-500"
                                : "border border-orange-500/40 bg-orange-500/20 text-orange-500"
                        }`}
                    >
                        {expense.isPaid ? (
                            <CheckCircle size={12} />
                        ) : (
                            <XCircle size={12} />
                        )}
                        <span>{expense.isPaid ? "Paid" : "Unpaid"}</span>
                    </div>
                    <div className="border-border bg-muted/50 text-muted-foreground rounded-full border px-2 py-0.5 text-xs font-medium capitalize">
                        {expense.type}
                    </div>
                </div>

                {expense.description && (
                    <p className="text-muted-foreground mb-3 text-sm">
                        {expense.description}
                    </p>
                )}

                <div className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
                    <DetailItem
                        icon={
                            <User
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                        }
                        label="Submitted By"
                        value={expense.submittedBy.name}
                    />
                    <DetailItem
                        icon={
                            <Receipt
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                        }
                        label="Amount"
                        value={`S$${formatNumber(Number(expense.totalAmount))}`}
                    />
                    <DetailItem
                        icon={
                            <Calendar
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                        }
                        label="Payment Date"
                        value={formatDate(expense.paymentDate)}
                    />
                    {expense.paidOn && (
                        <DetailItem
                            icon={
                                <Calendar
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                            }
                            label="Paid On"
                            value={formatDate(expense.paidOn)}
                        />
                    )}
                </div>
            </div>

            {canAccessExpenses && (
                <div className="text-muted-foreground flex flex-shrink-0 items-center self-center">
                    <ArrowRight size={18} />
                </div>
            )}
        </div>
    );

    if (canAccessExpenses) {
        return (
            <Link
                target="_blank"
                href={`/dashboard/expenses/${expense.id}`}
                className="bg-card border-border hover:border-primary/30 hover:bg-accent/30 block rounded-xl border p-6 shadow-sm transition-all duration-200"
            >
                {content}
            </Link>
        );
    }

    return (
        <div className="bg-card border-border rounded-xl border p-6 shadow-sm">
            {content}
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
