import {
    QUOTATION_PRICING_TYPES,
    QUOTATION_STATUS,
} from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createQuotationSchema = z.object({
    projectId: z.string().trim().min(1, "Project ID is required"),
    services: z
        .array(
            z.object({
                serviceId: z.string().trim().min(1, "Service ID is required"),
            })
        )
        .min(1, "At least one service is required"),
    totalExternalCosts: z.number().optional(),
    externalCost: z.number().optional(),
    agencyMarginPercentage: z.number().optional(),
    totalCost: z.number().min(1, "Total cost is required"),
    pricingType: z.enum(Object.values(QUOTATION_PRICING_TYPES)),
    status: z.enum(Object.values(QUOTATION_STATUS)),
});

export const updateQuotationSchema = createQuotationSchema.partial();

export type CreateQuotationSchema = z.infer<typeof createQuotationSchema>;

export type UpdateQuotationSchema = z.infer<typeof updateQuotationSchema>;
