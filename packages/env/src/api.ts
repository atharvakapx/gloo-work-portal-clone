import { z } from "zod";

console.log("process.env", process.env);

const apiEnvSchema = z.object({
    API_ENV: z.enum(["development", "production", "preview"]),
    TZ: z.string().default("Etc/UTC"),
    DATABASE_URL: z.string(),
    API_PORT: z.string().default("8000").transform(Number),
    BETTER_AUTH_SECRET: z.string(),
    RESEND_API_KEY: z.string(),
    S3_ACCESS_KEY_ID: z.string(),
    S3_SECRET_ACCESS_KEY: z.string(),
    S3_ENDPOINT: z.string(),
    S3_BUCKET: z.string(),
    S3_REGION: z.string(),
    S3_PUBLIC_URL: z.string(),
});

const parsed = apiEnvSchema.safeParse(process.env);

if (!parsed.success) {
    throw new Error(parsed.error.message);
}

export const API_ENV = {
    ...parsed.data,
};
