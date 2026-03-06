import { COST_TYPES, RENEWAL_TYPES } from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createCostSchema = z
    .object({
        name: z.string().trim().min(1, "Name is required"),
        description: z.string().trim().optional().nullable(),
        type: z.enum(Object.values(COST_TYPES)),
        amount: z.number("Amount is required").min(1, "Amount is required"),
        renewalType: z.enum(Object.values(RENEWAL_TYPES)).optional().nullable(),
        isTotal: z.boolean(),
        isOngoing: z.boolean(),
        renewalDate: z
            .string()
            .optional()
            .nullable()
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
        endDate: z
            .string()
            .optional()
            .nullable()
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
    })
    .refine(
        (data) => {
            // If type is subscription, renewal fields are required
            if (data.type === COST_TYPES.SUBSCRIPTION) {
                return !!data.renewalType && !!data.renewalDate;
            }
            return true;
        },
        {
            message:
                "Renewal type and date are required for subscription costs",
            path: ["renewalType"],
        }
    )
    .refine(
        (data) => {
            // If not ongoing, end date is required
            if (data.isOngoing === false) {
                return !!data.endDate;
            }
            return true;
        },
        {
            message: "End date is required when subscription is not ongoing",
            path: ["endDate"],
        }
    );

export const updateCostSchema = createCostSchema.partial();

export type CreateCostSchema = z.infer<typeof createCostSchema>;

export type UpdateCostSchema = z.infer<typeof updateCostSchema>;
