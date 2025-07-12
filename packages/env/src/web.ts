import { z } from "zod";

const webEnvSchema = z.object({
    NEXT_PUBLIC_API_URL: z.string(),
});

const envWithDefaults = {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
};

const parsed = webEnvSchema.safeParse(envWithDefaults);

if (!parsed.success) {
    throw new Error(parsed.error.message);
}

export const WEB_ENV = {
    ...parsed.data,
};
