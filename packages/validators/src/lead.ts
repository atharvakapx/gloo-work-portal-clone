import {
    LEAD_CLASSIFICATION,
    LEAD_STATUS,
    LEAD_TYPE,
} from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createLeadSchema = z.object({
    ownerId: z.string().trim().min(1, "Owner is required"),
    status: z.enum(Object.values(LEAD_STATUS)),
    projectName: z.string().trim().min(1, "Project name is required"),
    companyName: z.string().trim().min(1, "Company name is required"),
    companyUrl: z.string().trim().optional(),
    contactName: z.string().trim().min(1, "Contact name is required"),
    contactEmail: z.string().trim().optional(),
    classification: z.enum(Object.values(LEAD_CLASSIFICATION)),
    type: z.enum(Object.values(LEAD_TYPE)),
    confidence: z.union([
        z.literal(25),
        z.literal(50),
        z.literal(75),
        z.literal(100),
    ]),
    estimatedValue: z.number().optional().nullable(),
    estimatedCost: z.number().optional().nullable(),
    fileId: z.string().optional(),
    estimatedCloseDate: z
        .string()
        .min(1, "Estimated close date is required")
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
    additionalLinks: z
        .array(
            z.object({
                description: z.string(),
                link: z.string(),
            })
        )
        .optional(),
});

export const updateLeadSchema = createLeadSchema.partial().extend({
    statusFrom: z.enum(Object.values(LEAD_STATUS)).optional(),
});

export type CreateLeadSchema = z.infer<typeof createLeadSchema>;

export type UpdateLeadSchema = z.infer<typeof updateLeadSchema>;
