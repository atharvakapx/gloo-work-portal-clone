import { z } from "zod";

export const createTeamRuleSectionSchema = z.object({
    title: z.string().max(200, "Title too long").default(""),
    tabTitle: z
        .string()
        .min(1, "Tab title is required")
        .max(50, "Tab title too long"),
    slug: z
        .string()
        .min(1, "Slug is required")
        .regex(
            /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
            "Slug must be lowercase with hyphens only"
        ),
    content: z
        .string()
        .max(50000, "Content exceeds maximum length")
        .default(""),
    sortOrder: z.number().int().min(0).optional(),
    isPublished: z.boolean().optional().default(true),
});

export type CreateTeamRuleSectionSchema = z.infer<
    typeof createTeamRuleSectionSchema
>;

export const updateTeamRuleSectionSchema = z.object({
    title: z.string().max(200).optional(),
    tabTitle: z.string().min(1).max(50).optional(),
    slug: z
        .string()
        .min(1)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .optional(),
    content: z.string().max(50000).optional(),
    sortOrder: z.number().int().min(0).optional(),
    isPublished: z.boolean().optional(),
});

export type UpdateTeamRuleSectionSchema = z.infer<
    typeof updateTeamRuleSectionSchema
>;

export const reorderTeamRuleSectionsSchema = z.object({
    orderedIds: z
        .array(z.string().min(1))
        .min(1, "At least one ID is required"),
});

export type ReorderTeamRuleSectionsSchema = z.infer<
    typeof reorderTeamRuleSectionsSchema
>;
