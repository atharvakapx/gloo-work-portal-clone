"use client";

import { useSession } from "@/lib/auth";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    getNextMonday,
    toUTCDateOnlyISOString,
} from "@gloo-work-portal/utils/date";
import { X } from "lucide-react";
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
    } = useFormContext();

    const { data: session } = useSession();

    const { fields, append, remove } = useFieldArray({
        control,
        name: "items", // this will create form.items[0], form.items[1], ...
    });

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
            {/* submitted by */}
            <div className="border-border flex flex-col gap-2 rounded-md border p-3">
                <Label>Submitted by:</Label>
                <span className="font-medium">
                    {session?.user?.name || session?.user?.email}
                </span>
            </div>

            <ExpenseType />

            {/* payment date */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="paymentDate">Reimbursement Date *</Label>
                <Controller
                    control={control}
                    name="paymentDate"
                    defaultValue={toUTCDateOnlyISOString(
                        getNextMonday(new Date())
                    )}
                    render={({ field }) => (
                        <DatePicker
                            selected={
                                field.value ? new Date(field.value) : undefined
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

            {/* line items */}
            <div className="flex flex-col gap-3">
                <Label>Line Items</Label>

                {fields.map((item, index) => (
                    <div
                        key={item.id}
                        className="flex w-full flex-col gap-5 rounded-md border p-4"
                    >
                        <div className="gap5 flex w-full gap-5">
                            {/* item-description */}
                            <div className="w-full">
                                <Input
                                    {...register(`items.${index}.description`)}
                                    placeholder="Description"
                                />

                                {getItemError(
                                    errors.items as FieldErrors[] | undefined,
                                    index,
                                    "description"
                                ) && (
                                    <p className="text-sm text-red-500">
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
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* item-amount */}
                        <div className="w-full">
                            <Input
                                type="number"
                                step="0.01"
                                {...register(`items.${index}.amount`, {
                                    valueAsNumber: true,
                                })}
                                placeholder="Price"
                                min={0}
                                defaultValue={0}
                            />
                            {getItemError(
                                errors.items as FieldErrors[] | undefined,
                                index,
                                "amount"
                            ) && (
                                <p className="text-sm text-red-500">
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
                        <div className="flex items-center gap-3">
                            <Controller
                                control={control}
                                name={`items.${index}.includeGst`}
                                render={({ field }) => (
                                    <Checkbox
                                        id={`includeGst-${index}`}
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(Boolean(checked))
                                        }
                                    />
                                )}
                            />
                            <Label htmlFor={`includeGst-${index}`}>
                                Includes GST
                            </Label>
                        </div>

                        {/* File ID */}
                        <div className="flex flex-col gap-2">
                            <Label>Upload Receipt or Invoice *</Label>
                            <Controller
                                control={control}
                                name={`items.${index}.fileId`}
                                render={({ field }) => {
                                    return (
                                        <FileUploader
                                            type={UPLOAD_TYPES.EXPENSE_FILE}
                                            maxSizeInMB={20}
                                            onUploaded={(id) =>
                                                field.onChange(id)
                                            }
                                        />
                                    );
                                }}
                            />

                            {getItemError(
                                errors.items as FieldErrors[] | undefined,
                                index,
                                "fileId"
                            ) && (
                                <p className="text-sm text-red-500">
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
                    </div>
                ))}

                {errors.items && (
                    <p className="text-sm text-red-500">
                        {errors.items?.message as string}
                    </p>
                )}

                <Button
                    type="button"
                    variant="outline"
                    className="w-fit"
                    onClick={addItemHandler}
                >
                    + Add Item
                </Button>
            </div>
        </>
    );
}
