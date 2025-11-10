import { z } from "zod";

export const createQuotationSchema = z.object({
    clientId: z.string().trim().min(1, "Client ID is required"),
    projectId: z.string().trim().min(1, "Title is required"),
});

export const updateQuotationSchema = createQuotationSchema.partial();

export type CreateQuotationSchema = z.infer<typeof createQuotationSchema>;

export type UpdateQuotationSchema = z.infer<typeof updateQuotationSchema>;
