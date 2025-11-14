import { QUOTATION_PRICING_TYPES } from "@gloo-work-portal/constants/db";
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
    totalCost: z.number().min(1, "Total cost is required"),
    pricingType: z.enum(Object.values(QUOTATION_PRICING_TYPES)),
});

export const updateQuotationSchema = createQuotationSchema.partial();

export type CreateQuotationSchema = z.infer<typeof createQuotationSchema>;

export type UpdateQuotationSchema = z.infer<typeof updateQuotationSchema>;
