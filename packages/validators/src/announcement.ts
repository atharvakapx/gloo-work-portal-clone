import { z } from "zod";

export const createAnnouncementSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Title is required")
        .max(200, "Title too long"),
    content: z
        .string()
        .trim()
        .min(1, "Content is required")
        .max(50000, "Content exceeds maximum length"),
});

export type CreateAnnouncementSchema = z.infer<typeof createAnnouncementSchema>;

export const updateAnnouncementSchema = z.object({
    title: z.string().trim().min(1).max(200).optional(),
    content: z.string().trim().min(1).max(50000).optional(),
    requireReAck: z.boolean().optional().default(false),
});

export type UpdateAnnouncementSchema = z.infer<typeof updateAnnouncementSchema>;
