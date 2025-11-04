import { CLIENT_TYPES } from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createClientSchema = z.object({
    organizationName: z.string().trim().min(1, "Organization name is required"),
    type: z.enum(Object.values(CLIENT_TYPES)),
    description: z.string().trim().optional(),
    isActive: z.boolean().default(true),
    address: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    website: z.string().trim().pipe(z.url()).optional().or(z.literal("")),
    notes: z.string().trim().optional().nullable(),
    additionalLinks: z
        .array(
            z.object({
                description: z.string(),
                link: z.string(),
            })
        )
        .optional(),
    clientContacts: z
        .array(
            z.object({
                name: z.string().trim().min(1, "Contact name is required"),
                email: z
                    .string()
                    .trim()
                    .pipe(z.email())
                    .optional()
                    .or(z.literal("")),
                isPrimary: z.boolean().default(false),
            })
        )
        .min(1, "At least one contact is required"),
});

export const updateClientSchema = createClientSchema.partial();

export type CreateClientSchema = z.infer<typeof createClientSchema>;

export type UpdateClientSchema = z.infer<typeof updateClientSchema>;
