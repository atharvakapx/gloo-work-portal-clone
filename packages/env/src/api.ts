import { z } from "zod";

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
    ENCRYPTION_SECRET: z.string(),
    WEBAPP_URL: z.string(),
    DISCORD_WEBHOOK_URL: z.string().optional(),
    GOOGLE_CLIENT_ID: z.string(),
    GOOGLE_CLIENT_SECRET: z.string(),
    SENTRY_DSN: z.string().optional(),
});

const parsed = apiEnvSchema.safeParse(process.env);

if (!parsed.success) {
    throw new Error(parsed.error.message);
}

export const API_ENV = {
    ...parsed.data,
};
