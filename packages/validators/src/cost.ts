import { COST_TYPES, RENEWAL_TYPES } from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createCostSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    description: z.string().trim().optional().nullable(),
    type: z.enum(Object.values(COST_TYPES)),
    amount: z.number("Amount is required").min(1, "Amount is required"),
    renewalType: z.enum(Object.values(RENEWAL_TYPES)),
    isTotal: z.boolean(),
    renewalDate: z.string().check((val) => {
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
});

export const updateCostSchema = createCostSchema.partial();

export type CreateCostSchema = z.infer<typeof createCostSchema>;

export type UpdateCostSchema = z.infer<typeof updateCostSchema>;
