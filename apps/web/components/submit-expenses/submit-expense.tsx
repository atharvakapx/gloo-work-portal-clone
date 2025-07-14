"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createExpenseSchema,
    type CreateExpenseSchema,
} from "@gloo-work-portal/validators/expense";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { useBoolean } from "usehooks-ts";
import { SubmitExpenseForm } from "./submit-expenses-form";

export function SubmitExpense({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const methods = useForm({
        resolver: zodResolver(createExpenseSchema),
    });

    const {
        value: isLoading,
        setTrue: startLoading,
        setFalse: stopLoading,
    } = useBoolean();

    async function onSubmit(data: CreateExpenseSchema) {
        const toast = new ToastNotification("expense-form");

        try {
            startLoading();

            toast.loading("Saving expense...");

            // TODO: Add main logic here

            console.log("FINAL SUBMIT DATA =>", data);

            toast.success("Expense saved successfully!");
        } catch (error) {
            toast.error("Error logging in", {
                description: getErrorMessage(error),
            });
        } finally {
            stopLoading();
        }
    }

    console.log("FORM STATE=> ", methods.formState.errors);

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
                    onSubmit={methods.handleSubmit(onSubmit)}
                    className="mx-auto flex h-full w-full max-w-2xl flex-col gap-6 rounded-2xl p-8 shadow-2xl"
                >
                    <SubmitExpenseForm />

                    {/* button */}
                    <Button
                        type="submit"
                        className="mt-4 w-full"
                        size="lg"
                        isLoading={isLoading}
                    >
                        Submit Expense
                    </Button>
                </form>
            </FormProvider>
        </div>
    );
}
