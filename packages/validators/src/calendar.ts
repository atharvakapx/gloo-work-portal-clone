import { z } from "zod";

export const connectCalendarSchema = z.object({
    code: z.string().trim().min(1, "Code is required"),
});

export type ConnectCalendarSchema = z.infer<typeof connectCalendarSchema>;
