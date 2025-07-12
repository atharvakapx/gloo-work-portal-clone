"use client";

import { useSession } from "@/lib/auth";
import { expenseSchema, type ExpenseSchema } from "@/lib/validators";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { arktypeResolver } from "@hookform/resolvers/arktype";
import { FormProvider, useForm } from "react-hook-form";
import { useBoolean } from "usehooks-ts";
import { SubmitExpenseForm } from "./submit-expenses-form";

export function SubmitExpense({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { data: session } = useSession();

    const methods = useForm<ExpenseSchema>({
        mode: "onSubmit",
        resolver: arktypeResolver(expenseSchema),
        defaultValues: {
            submittedBy: session?.user.id ?? "",
            type: "staff",
            includeGST: false,
        },
    });

    const {
        value: isLoading,
        setTrue: startLoading,
        setFalse: stopLoading,
    } = useBoolean();

    async function onSubmit(data: ExpenseSchema) {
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
                "flex h-[calc(100dvh-100px)] flex-1 flex-col overflow-y-auto py-10",
                className
            )}
            {...props}
        >
            <FormProvider {...methods}>
                <form
                    onSubmit={methods.handleSubmit(onSubmit)}
                    className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-2xl p-8 shadow-2xl"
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
