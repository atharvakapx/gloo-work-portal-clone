import { z } from "zod";

export const createDepartmentSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    description: z.string().trim().optional(),
    baseRatePerHour: z.number().min(0, "Base rate is required"),
    agencyRatePerHour: z.number().min(0, "Agency rate is required"),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export type CreateDepartmentSchema = z.infer<typeof createDepartmentSchema>;

export type UpdateDepartmentSchema = z.infer<typeof updateDepartmentSchema>;
