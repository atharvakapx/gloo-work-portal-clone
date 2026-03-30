import {
    constructDateFromISOString,
    getStartOfToday,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createTaskSubmissionSchema = z.object({
    responseBy: z.string().min(1, "User is required!"),
    description: z.string().min(1, "Description is required!"),
    responseDeadline: z
        .string()
        .min(1, "Response deadline is required")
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
                        message: "Response deadline cannot be in the past",
                        input: val.value,
                    });
                }
            }
        })
        .transform((val) => val && constructDateFromISOString(val)),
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

export type CreateTaskSubmissionSchema = z.infer<
    typeof createTaskSubmissionSchema
>;
