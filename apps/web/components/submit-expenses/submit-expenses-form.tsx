"use client";

import { useSession } from "@/lib/auth";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { FileUploader } from "@gloo-work-portal/ui/components/file-uploader";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { X } from "lucide-react";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import { ExpenseType } from "./expense-type";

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

    return (
        <>
            {/* submitted by */}
            <div className="border-border flex flex-col gap-2 rounded-md border p-3">
                <Label htmlFor="submittedBy">Submitted by:</Label>
                <span className="font-medium">
                    {session?.user?.name || session?.user?.email}
                </span>
                {errors.submittedBy && (
                    <p className="text-sm text-red-500">
                        {errors.submittedBy?.message as string}
                    </p>
                )}
            </div>

            <ExpenseType />

            {/* payment date */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="paymentDate">Payment Date *</Label>
                <Controller
                    control={control}
                    name="paymentDate"
                    render={({ field }) => (
                        <DatePicker
                            selected={field.value}
                            onSelect={field.onChange}
                        />
                    )}
                />
                {errors.paymentDate && (
                    <p className="text-sm text-red-500">
                        {errors.paymentDate?.message as string}
                    </p>
                )}
            </div>

            {/* file uploader (fileId) */}
            <div className="flex flex-col gap-2">
                <Label>Upload Receipt or Invoice *</Label>
                <FileUploader />
                {errors.fileId && (
                    <p className="text-sm text-red-500">
                        {errors.fileId?.message as string}
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-3">
                <Label>Line Items</Label>

                {fields.map((item, index) => (
                    <div key={item.id} className="flex items-start gap-5">
                        <Input
                            {...register(`items.${index}.description`)}
                            placeholder="Description"
                            className="w-4/5"
                        />
                        <Input
                            type="number"
                            step="0.01"
                            {...register(`items.${index}.price`, {
                                valueAsNumber: true,
                            })}
                            placeholder="Price"
                            className="w-1/5"
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(index)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                ))}

                <Button
                    type="button"
                    variant="outline"
                    className="w-fit"
                    onClick={() => append({ description: "", price: "" })}
                >
                    + Add Item
                </Button>

                {/* show error if any */}
                {errors.items && (
                    <p className="text-sm text-red-500">
                        {errors.items?.message as string}
                    </p>
                )}
            </div>

            {/* gst */}
            <div className="border-border flex items-center gap-3 rounded-md border p-3">
                <Controller
                    control={control}
                    name="includeGST"
                    render={({ field }) => (
                        <Checkbox
                            id="includeGST"
                            checked={field.value}
                            onCheckedChange={(checked) =>
                                field.onChange(Boolean(checked))
                            }
                        />
                    )}
                />
                <Label htmlFor="includeGST" className="w-full cursor-pointer">
                    Payments include GST
                </Label>
            </div>
        </>
    );
}
