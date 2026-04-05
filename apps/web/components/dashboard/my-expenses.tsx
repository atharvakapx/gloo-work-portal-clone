"use client";

import { useDashboardSummary } from "@/hooks/dashboard/useDashboardSummary";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-empty-state";
import { Receipt } from "lucide-react";
import Link from "next/link";

type MyExpensesProps = {
    userId: string;
};

export function MyExpenses({ userId }: MyExpensesProps) {
    const { data, isLoading } = useDashboardSummary(userId);

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Receipt className="size-5" />
                        My Expenses
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-muted-foreground animate-pulse">
                        Loading…
                    </div>
                </CardContent>
            </Card>
        );
    }

    const summary = data?.expenseSummary;
    const hasExpenses =
        (summary?.unpaidCount ?? 0) > 0 || (summary?.pendingCount ?? 0) > 0;

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Receipt className="size-5" />
                    My Expenses
                    {hasExpenses && (
                        <span className="ml-auto rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-medium text-orange-500">
                            {summary?.unpaidCount ?? 0} unpaid
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {!hasExpenses ? (
                    <DashboardEmptyState message="All expenses settled" />
                ) : (
                    <div className="flex flex-col gap-3">
                        {(summary?.recentExpenses ?? []).length > 0 ? (
                            summary?.recentExpenses.map((expense) => (
                                <div
                                    key={expense.id}
                                    className="bg-muted/50 flex items-center justify-between rounded-lg p-3"
                                >
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-foreground text-sm font-medium">
                                            {expense.description ||
                                                expense.type}
                                        </span>
                                        <span className="text-muted-foreground text-xs">
                                            Unpaid
                                        </span>
                                    </div>
                                    <span className="text-foreground font-semibold">
                                        $
                                        {Number(expense.totalAmount).toFixed(2)}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div className="bg-muted/50 flex items-center justify-between rounded-lg p-3">
                                <span className="text-muted-foreground text-sm">
                                    Unpaid
                                </span>
                                <div className="flex flex-col items-end">
                                    <span className="text-foreground font-semibold">
                                        $
                                        {(summary?.unpaidAmount ?? 0).toFixed(
                                            2
                                        )}
                                    </span>
                                    <span className="text-muted-foreground text-xs">
                                        {summary?.unpaidCount ?? 0} expense
                                        {(summary?.unpaidCount ?? 0) !== 1
                                            ? "s"
                                            : ""}
                                    </span>
                                </div>
                            </div>
                        )}
                        <Link
                            href="/dashboard/expenses"
                            className="text-primary text-center text-sm hover:underline"
                        >
                            View all expenses
                        </Link>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
