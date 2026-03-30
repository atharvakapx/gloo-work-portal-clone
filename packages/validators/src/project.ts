import {
    INVOICE_STATUS,
    PROJECT_STATUS,
    PROJECT_TYPE,
} from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    getStartOfToday,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

const projectInvoiceSchema = z.object({
    id: z.string().optional(),
    invoiceDate: z
        .string()
        .min(1, "Invoice date is required")
        .check((val) => {
            if (val.value) {
                const date = constructDateFromISOString(val.value);
                if (!isValidDate(date)) {
                    val.issues.push({
                        code: "custom",
                        message: "Invalid date, it should be ISO format",
                        input: val.value,
                    });
                }
            }
        }),
    amount: z.number().positive("Amount must be positive"),
    fileId: z.string().optional(),
    status: z.enum(Object.values(INVOICE_STATUS)).default("new"),
});

export const createProjectSchema = z
    .object({
        clientId: z.string().trim().min(1, "Client ID is required"),
        title: z.string().trim().min(1, "Title is required"),
        status: z.enum(Object.values(PROJECT_STATUS)),
        type: z.enum(Object.values(PROJECT_TYPE)),
        description: z.string().trim().optional(),
        startDate: z
            .string()
            .min(1, "Start date is required")
            .check((val) => {
                if (val.value) {
                    const date = constructDateFromISOString(val.value);
                    if (!isValidDate(date)) {
                        val.issues.push({
                            code: "custom",
                            message: "Invalid date, it should be ISO format",
                            input: val.value,
                        });
                    } else if (date < getStartOfToday()) {
                        val.issues.push({
                            code: "custom",
                            message: "Start date cannot be in the past",
                            input: val.value,
                        });
                    }
                }
            })
            .transform((val) => val && constructDateFromISOString(val)),
        endDate: z
            .string()
            .optional()
            .check((val) => {
                if (val.value) {
                    const date = constructDateFromISOString(val.value);
                    if (!isValidDate(date)) {
                        val.issues.push({
                            code: "custom",
                            message: "Invalid date, it should be ISO format",
                            input: val.value,
                        });
                    } else if (date < getStartOfToday()) {
                        val.issues.push({
                            code: "custom",
                            message: "End date cannot be in the past",
                            input: val.value,
                        });
                    }
                }
            })
            .transform((val) => val && constructDateFromISOString(val)),
        additionalLinks: z
            .array(z.object({ description: z.string(), link: z.string() }))
            .optional()
            .default([]),
        invoices: z.array(projectInvoiceSchema).optional().default([]),
    })
    .check((ctx) => {
        if (ctx.value.startDate && ctx.value.endDate) {
            if (ctx.value.endDate < ctx.value.startDate) {
                ctx.issues.push({
                    code: "custom",
                    path: ["endDate"],
                    input: ctx.value,
                    message: "End date must be on or after the start date",
                });
            }
        }
    });

export const updateProjectSchema = createProjectSchema
    .partial()
    .extend({
        // Override date fields to remove past-date validation for updates
        // (existing projects can have dates in the past)
        startDate: z
            .string()
            .min(1, "Start date is required")
            .check((val) => {
                if (val.value) {
                    const date = constructDateFromISOString(val.value);
                    if (!isValidDate(date)) {
                        val.issues.push({
                            code: "custom",
                            message: "Invalid date, it should be ISO format",
                            input: val.value,
                        });
                    }
                }
            })
            .optional(),
        endDate: z
            .string()
            .check((val) => {
                if (val.value) {
                    const date = constructDateFromISOString(val.value);
                    if (!isValidDate(date)) {
                        val.issues.push({
                            code: "custom",
                            message: "Invalid date, it should be ISO format",
                            input: val.value,
                        });
                    }
                }
            })
            .optional(),
    })
    .check((ctx) => {
        if (ctx.value.startDate && ctx.value.endDate) {
            if (ctx.value.endDate < ctx.value.startDate) {
                ctx.issues.push({
                    code: "custom",
                    path: ["endDate"],
                    input: ctx.value,
                    message: "End date must be on or after the start date",
                });
            }
        }
    });

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;

export type UpdateProjectSchema = z.infer<typeof updateProjectSchema>;
