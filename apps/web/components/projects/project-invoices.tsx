"use client";

import {
    GlassCard,
    GlassDateField,
    GlassFormSection,
    GlassInputField,
} from "@/components/ui/glass";
import { FileUploader } from "@/components/upload/file-uploader";
import type { ProjectInvoice } from "@gloo-work-portal/api-types";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Receipt, X } from "lucide-react";
import type { FieldErrors } from "react-hook-form";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";

function getItemError(
    errors: FieldErrors[] | undefined,
    index: number,
    field: string
): string | undefined {
    return errors?.[index]?.[field]?.message as string | undefined;
}

interface ProjectInvoicesProps {
    defaultData?: ProjectInvoice[];
}

export function ProjectInvoices({ defaultData }: ProjectInvoicesProps) {
    const {
        control,
        register,
        formState: { errors },
        watch,
        setValue,
    } = useFormContext();

    const { fields, append, remove } = useFieldArray({
        control,
        name: "invoices",
    });

    const invoices = watch("invoices") || [];

    const totalAmount = invoices.reduce(
        (sum: number, inv: { amount?: number }) =>
            sum + (Number(inv?.amount) || 0),
        0
    );

    const paidCount = invoices.filter(
        (inv: { isPaid?: boolean }) => inv?.isPaid
    ).length;

    function addInvoiceHandler() {
        append({
            invoiceDate: "",
            amount: 0,
            fileId: undefined,
            isPaid: false,
        });
    }

    return (
        <GlassFormSection
            title="Invoices"
            description="Add invoices for this project"
            icon={<Receipt className="size-5" />}
        >
            <div className="space-y-4">
                {fields.map((item, index) => {
                    const existingFile = defaultData?.[index]?.file;

                    return (
                        <GlassCard
                            key={item.id}
                            variant="subtle"
                            className="hover:border-border/50 p-6 transition-all duration-200"
                        >
                            <div className="mb-4 flex items-start gap-4">
                                {/* Invoice Date */}
                                <div className="flex-1">
                                    <GlassDateField
                                        name={`invoices.${index}.invoiceDate`}
                                        label="Invoice Date *"
                                        control={control}
                                        error={getItemError(
                                            errors.invoices as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "invoiceDate"
                                        )}
                                        onDateSelect={(
                                            date: Date | undefined
                                        ) => {
                                            const iso = date
                                                ? toUTCDateOnlyISOString(date)
                                                : "";
                                            setValue(
                                                `invoices.${index}.invoiceDate`,
                                                iso
                                            );
                                        }}
                                        defaultValue={
                                            defaultData?.[index]?.invoiceDate
                                                ? new Date(
                                                      defaultData[index]
                                                          .invoiceDate
                                                  )
                                                : undefined
                                        }
                                    />
                                </div>

                                {/* Amount */}
                                <div className="flex-1">
                                    <GlassInputField
                                        prefix="S$"
                                        type="number"
                                        step="0.01"
                                        label="Amount *"
                                        register={register}
                                        registerOptions={{
                                            valueAsNumber: true,
                                        }}
                                        min={0}
                                        name={`invoices.${index}.amount`}
                                        error={getItemError(
                                            errors.invoices as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "amount"
                                        )}
                                    />
                                </div>

                                {/* Is Paid */}
                                <div className="flex flex-col gap-2">
                                    <Label className="text-card-foreground text-sm font-semibold">
                                        Payment Status
                                    </Label>
                                    <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border p-2">
                                        <Controller
                                            control={control}
                                            name={`invoices.${index}.isPaid`}
                                            render={({ field }) => (
                                                <Checkbox
                                                    id={`isPaid-${index}`}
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
                                            htmlFor={`isPaid-${index}`}
                                            className="text-sm font-medium"
                                        >
                                            Paid
                                        </Label>
                                    </div>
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

                            {/* File Upload */}
                            <div className="flex flex-col gap-3">
                                <Label className="text-card-foreground font-semibold">
                                    Upload Invoice (Optional)
                                </Label>
                                <div className="bg-card/20 border-border/30 rounded-lg border p-4">
                                    <Controller
                                        control={control}
                                        name={`invoices.${index}.fileId`}
                                        render={({ field }) => (
                                            <FileUploader
                                                type={
                                                    UPLOAD_TYPES.PROJECT_INVOICE_FILE
                                                }
                                                maxSizeInMB={20}
                                                onUploaded={(id) =>
                                                    field.onChange(id)
                                                }
                                                fileAcceptTypes="image/*,application/pdf"
                                                defaultValue={existingFile?.url}
                                            />
                                        )}
                                    />
                                </div>

                                {getItemError(
                                    errors.invoices as
                                        | FieldErrors[]
                                        | undefined,
                                    index,
                                    "fileId"
                                ) && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {getItemError(
                                            errors.invoices as
                                                | FieldErrors[]
                                                | undefined,
                                            index,
                                            "fileId"
                                        )}
                                    </p>
                                )}
                            </div>
                        </GlassCard>
                    );
                })}
            </div>

            {errors.invoices &&
                ((errors.invoices as { root?: { message?: string } })?.root
                    ?.message ||
                    (!Array.isArray(errors.invoices) &&
                        (errors.invoices as { message?: string })
                            ?.message)) && (
                    <p className="px-2 text-sm text-red-500">
                        {(
                            errors.invoices as {
                                root?: { message?: string };
                                message?: string;
                            }
                        )?.root?.message ||
                            (errors.invoices as { message?: string })?.message}
                    </p>
                )}

            {/* Summary */}
            {fields.length > 0 && (
                <div className="border-border/30 from-primary/5 to-primary/10 mt-4 rounded-lg border bg-gradient-to-br p-4">
                    <div className="flex items-center justify-between">
                        <div className="text-muted-foreground text-sm">
                            <span className="font-medium">{fields.length}</span>{" "}
                            invoice(s)
                            {" • "}
                            <span className="font-medium">
                                {paidCount}
                            </span>{" "}
                            paid
                        </div>
                        <div className="text-right">
                            <p className="text-muted-foreground text-xs">
                                Total Amount
                            </p>
                            <p className="text-primary text-xl font-bold">
                                {formatNumber(totalAmount)}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="border-border/30 mt-6 border-t pt-4">
                <Button
                    type="button"
                    variant="outline"
                    className="bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary w-fit font-semibold"
                    onClick={addInvoiceHandler}
                >
                    + Add Invoice
                </Button>
            </div>
        </GlassFormSection>
    );
}
