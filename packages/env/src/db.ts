import { z } from "zod";

const dbEnvSchema = z.object({
    DATABASE_URL: z.string(),
});

const parsed = dbEnvSchema.safeParse(process.env);

if (!parsed.success) {
    throw new Error(parsed.error.message);
}

export const DB_ENV = parsed.data;
