import { z } from "zod";

const webEnvSchema = z.object({
    NEXT_PUBLIC_API_URL: z.string(),
    NEXT_PUBLIC_BASE_URL: z.string(),
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: z.string().min(1),
});

const envWithDefaults = {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
};

const parsed = webEnvSchema.safeParse(envWithDefaults);

if (!parsed.success) {
    throw new Error(parsed.error.message);
}

export const WEB_ENV = {
    ...parsed.data,
};
