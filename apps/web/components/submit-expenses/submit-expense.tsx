"use client";

import { useCreateExpense } from "@/hooks/expenses/useCreateExpense";
import { EXPENSE_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import {
    getNextMonday,
    toUTCDateOnlyISOString,
} from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createExpenseSchema,
    type CreateExpenseSchema,
} from "@gloo-work-portal/validators/expense";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { SubmitExpenseForm } from "./submit-expenses-form";

export function SubmitExpense({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const [resetKey, setResetKey] = useState(0);

    const methods = useForm({
        resolver: zodResolver(createExpenseSchema),
        defaultValues: {
            paymentDate: toUTCDateOnlyISOString(getNextMonday(new Date())),
            type: EXPENSE_TYPES.STAFF,
        },
    });

    const { mutateAsync, isPending } = useCreateExpense();

    async function onSubmit(data: CreateExpenseSchema) {
        const toast = new ToastNotification("expense-form");

        try {
            toast.loading("Submitting expense");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Expense submit successfully!");
            methods.reset();

            setResetKey((prev) => prev + 1);
        } catch (error) {
            toast.error("Failed to submit expense", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div
            className={cn(
                "max-h-full w-full flex-1 overflow-auto p-6 sm:p-10",
                className
            )}
            {...props}
        >
            <FormProvider {...methods}>
                <form
                    key={resetKey}
                    onSubmit={methods.handleSubmit(onSubmit)}
                    className="mx-auto flex h-full w-full max-w-3xl flex-col gap-6 rounded-2xl p-8 shadow-2xl"
                >
                    <SubmitExpenseForm />

                    {/* button */}
                    <Button
                        type="submit"
                        className="mt-4 w-full"
                        size="lg"
                        isLoading={isPending}
                    >
                        Submit Expense
                    </Button>
                </form>
            </FormProvider>
        </div>
    );
}
