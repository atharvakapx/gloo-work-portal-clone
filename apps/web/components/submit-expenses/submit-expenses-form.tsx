"use client";

import { GlassCard, GlassFormSection } from "@/components/ui/glass";
import { useSession } from "@/lib/auth";
import { EXPENSE_TYPES, UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    getNextMonday,
    toUTCDateOnlyISOString,
} from "@gloo-work-portal/utils/date";
import { Calendar, Receipt, User, X } from "lucide-react";
import type { FieldErrors } from "react-hook-form";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import { FileUploader } from "../upload/file-uploader";
import { ExpenseType } from "./expense-type";

function getItemError(
    errors: FieldErrors[] | undefined,
    index: number,
    field: string
): string | undefined {
    return errors?.[index]?.[field]?.message as string | undefined;
}

export function SubmitExpenseForm() {
    const {
        control,
        register,
        formState: { errors },
        watch,
    } = useFormContext();

    const { data: session } = useSession();

    const { fields, append, remove } = useFieldArray({
        control,
        name: "items", // this will create form.items[0], form.items[1], ...
    });

    const expenseType = watch("type");

    function addItemHandler() {
        append({
            description: "",
            amount: "",
            fileId: undefined,
            includeGst: false,
        });
    }

    return (
        <>
            <GlassFormSection
                title="Expense Submission"
                description={`Submitted by ${session?.user?.name || session?.user?.email}`}
                icon={<User className="size-5" />}
            >
                <div></div>
            </GlassFormSection>

            <ExpenseType />

            <GlassFormSection
                title={
                    expenseType === EXPENSE_TYPES.PROJECT
                        ? "Payment Date"
                        : "Reimbursement Date"
                }
                description={
                    expenseType === EXPENSE_TYPES.PROJECT
                        ? "When do you need this payment to be made?"
                        : "When do you need to be reimbursed?"
                }
                icon={<Calendar className="size-5" />}
            >
                <div className="flex w-full flex-col gap-3">
                    <Label
                        htmlFor="paymentDate"
                        className="text-card-foreground font-semibold"
                    >
                        {expenseType === EXPENSE_TYPES.PROJECT
                            ? "Payment Date *"
                            : "Reimbursement Date *"}
                    </Label>
                    <Controller
                        control={control}
                        name="paymentDate"
                        defaultValue={toUTCDateOnlyISOString(
                            getNextMonday(new Date())
                        )}
                        render={({ field }) => (
                            <DatePicker
                                selected={
                                    field.value
                                        ? new Date(field.value)
                                        : undefined
                                }
                                onSelect={(date) => {
                                    const iso = date
                                        ? toUTCDateOnlyISOString(date)
                                        : "";
                                    field.onChange(iso);
                                }}
                            />
                        )}
                    />

                    {errors.paymentDate && (
                        <p className="text-sm text-red-500">
                            {errors.paymentDate?.message as string}
                        </p>
                    )}
                </div>
            </GlassFormSection>

            <GlassFormSection
                title="Expense Items"
                description="Add all your expense items with receipts"
                icon={<Receipt className="size-5" />}
            >
                <div className="space-y-4">
                    {fields.map((item, index) => (
                        <GlassCard
                            key={item.id}
                            variant="subtle"
                            className="hover:border-border/50 p-6 transition-all duration-200"
                        >
                            <div className="mb-4 flex w-full items-start gap-4">
                                {/* item-description */}
                                <div className="flex-1">
                                    <Label className="text-card-foreground mb-2 block text-sm font-semibold">
                                        Description
                                    </Label>
                                    <Input
                                        {...register(
                                            `items.${index}.description`
                                        )}
                                        placeholder="What did you purchase?"
                                        className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 transition-colors"
                                    />

                                    {getItemError(
                                        errors.items as
                                            | FieldErrors[]
                                            | undefined,
                                        index,
                                        "description"
                                    ) && (
                                        <p className="mt-1 text-sm text-red-500">
                                            {getItemError(
                                                errors.items as
                                                    | FieldErrors[]
                                                    | undefined,
                                                index,
                                                "description"
                                            )}
                                        </p>
                                    )}
                                </div>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => remove(index)}
                                    className="mt-6 transition-colors hover:bg-red-500/10 hover:text-red-500"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>

                            {/* item-amount */}
                            <div className="mb-4 grid grid-cols-2 gap-4">
                                <div>
                                    <Label className="text-card-foreground mb-2 block text-sm font-semibold">
                                        Amount
                                    </Label>
                                    <div className="relative">
                                        <span className="text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 transform text-sm">
                                            S$
                                        </span>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            {...register(
                                                `items.${index}.amount`,
                                                {
                                                    valueAsNumber: true,
                                                }
                                            )}
                                            placeholder="0.00"
                                            min={0}
                                            defaultValue={0}
                                            className="bg-card/20 border-border/40 hover:bg-card/40 focus:bg-card/60 pl-8 transition-colors"
                                        />
                                    </div>
                                    {getItemError(
                                        errors.items as
                                            | FieldErrors[]
                                            | undefined,
                                        index,
                                        "amount"
                                    ) && (
                                        <p className="mt-1 text-sm text-red-500">
                                            {getItemError(
                                                errors.items as
                                                    | FieldErrors[]
                                                    | undefined,
                                                index,
                                                "amount"
                                            )}
                                        </p>
                                    )}
                                </div>

                                {/* Include GST */}
                                <div className="flex flex-col gap-2">
                                    <Label className="text-card-foreground text-sm font-semibold">
                                        Tax Information
                                    </Label>
                                    <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border p-3">
                                        <Controller
                                            control={control}
                                            name={`items.${index}.includeGst`}
                                            render={({ field }) => (
                                                <Checkbox
                                                    id={`includeGst-${index}`}
                                                    checked={field.value}
                                                    onCheckedChange={(
                                                        checked
                                                    ) =>
                                                        field.onChange(
                                                            Boolean(checked)
                                                        )
                                                    }
                                                />
                                            )}
                                        />
                                        <Label
                                            htmlFor={`includeGst-${index}`}
                                            className="text-sm font-medium"
                                        >
                                            Includes GST
                                        </Label>
                                    </div>
                                </div>
                            </div>

                            {/* File ID */}
                            <div className="flex flex-col gap-3">
                                <Label className="text-card-foreground font-semibold">
                                    Upload Receipt or Invoice *
                                </Label>
                                <div className="bg-card/20 border-border/30 rounded-lg border p-4">
                                    <Controller
                                        control={control}
                                        name={`items.${index}.fileId`}
                                        render={({ field }) => {
                                            return (
                                                <FileUploader
                                                    type={
                                                        UPLOAD_TYPES.EXPENSE_FILE
                                                    }
                                                    maxSizeInMB={20}
                                                    onUploaded={(id) =>
                                                        field.onChange(id)
                                                    }
                                                    fileAcceptTypes="image/*,application/pdf"
                                                />
                                            );
                                        }}
                                    />
                                </div>

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    index,
                                    "fileId"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.items as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "fileId"
                                        )}
                                    </p>
                                )}
                            </div>
                        </GlassCard>
                    ))}
                </div>

                {errors.items && (
                    <p className="px-2 text-sm text-red-500">
                        {errors.items?.message as string}
                    </p>
                )}

                <div className="border-border/30 mt-6 border-t pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        className="bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary w-fit font-semibold"
                        onClick={addItemHandler}
                    >
                        + Add Expense Item
                    </Button>
                </div>
            </GlassFormSection>
        </>
    );
}
