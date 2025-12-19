import {
    BILLING_STATUS,
    CAMPAIGN_STATUS,
    POOF_PROFIT_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createCampaignSchema = z.object({
    clientId: z.string().trim().min(1, "Client is required"),
    projectId: z.string().trim().min(1, "Project is required"),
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
        .transform((val) => val && constructDateFromISOString(val)),
    endDate: z
        .string()
        .min(1, "End date is required")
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
    billedAmount: z.number().min(0, "Billed amount is required"),
    billingStatus: z.enum(Object.values(BILLING_STATUS)),
    poofProfitType: z.enum(Object.values(POOF_PROFIT_TYPES)),
    poofProfitAmount: z.number().min(0, "Billed amount is required"),
    status: z.enum(Object.values(CAMPAIGN_STATUS)),
    spentAmount: z.number().min(0, "Billed amount is required"),
    fileId: z.string().optional(),
    additionalLinks: z
        .array(
            z.object({
                description: z.string(),
                link: z.string(),
            })
        )
        .optional(),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export type CreateCampaignSchema = z.infer<typeof createCampaignSchema>;

export type UpdateCampaignSchema = z.infer<typeof updateCampaignSchema>;
