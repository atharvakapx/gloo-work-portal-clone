import { PROJECT_STATUS } from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createProjectSchema = z.object({
    clientId: z.string().trim().min(1, "Client ID is required"),
    title: z.string().trim().min(1, "Title is required"),
    status: z.enum(Object.values(PROJECT_STATUS)),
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
                }
            }
        })
        .transform((val) => val && constructDateFromISOString(val)),
    revenue: z.number().min(0, "Revenue must be a positive number"),
});
// .check((ctx) => {
// });

export const updateProjectSchema = createProjectSchema.partial();

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;

export type UpdateProjectSchema = z.infer<typeof updateProjectSchema>;
