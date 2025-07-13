import { EXPENSE_TYPES } from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    getNextMonday,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createExpenseSchema = z
    .object({
        type: z.enum(Object.values(EXPENSE_TYPES)),
        paymentDate: z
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
                    }
                }
            })
            .transform((val) => val && constructDateFromISOString(val)),
        items: z
            .array(
                z.object({
                    description: z.string().min(1, "Description is required"),
                    amount: z
                        .number()
                        .min(1, "Amount is required")
                        .min(0, { error: "Invalid amount!" }),
                    includeGst: z.boolean().optional(),
                    fileId: z
                        .string("File ID is required")
                        .min(1, "File ID is required"),
                }),
                "At least one expense item in required!"
            )
            .min(1, "At least one expense item is required"),
        description: z.string().optional(),
        projectId: z.string().optional(),
    })
    .check((ctx) => {
        if (ctx.value.type === "misc" || ctx.value.type === "project") {
            if (ctx.value.paymentDate === undefined) {
                ctx.issues.push({
                    code: "custom",
                    input: ctx.value,
                    message:
                        "Payment date is required if type is misc or project",
                    path: ["paymentDate"],
                });
            }

            if (ctx.value.paymentDate && ctx.value.paymentDate <= new Date()) {
                ctx.issues.push({
                    code: "custom",
                    input: ctx.value,
                    message: "Payment date needs to be in the future",
                    path: ["paymentDate"],
                });
            }
        }

        if (ctx.value.type === "staff" && ctx.value.paymentDate) {
            const nextMonday = getNextMonday(new Date());

            if (
                ctx.value.paymentDate.toDateString() !==
                nextMonday.toDateString()
            ) {
                ctx.issues.push({
                    code: "custom",
                    input: ctx.value,
                    message:
                        "Payment date should be next monday for staff expenses",
                    path: ["paymentDate"],
                });
            }
        }

        if (ctx.value.type === "project" && !ctx.value.projectId) {
            ctx.issues.push({
                code: "custom",
                input: ctx.value,
                message: "Project ID is required for project expenses",
                path: ["projectId"],
            });
        }

        if (ctx.value.type === "misc" && !ctx.value.description) {
            ctx.issues.push({
                code: "custom",
                input: ctx.value,
                message: "Description is required for misc expenses",
                path: ["description"],
            });
        }
    });

export type CreateExpenseSchema = z.infer<typeof createExpenseSchema>;
