import { ArkErrors, type } from "arktype";

const WebEnvType = type({
    NEXT_PUBLIC_API_URL: "string",
});

const envWithDefaults = {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
};

const webEnv = WebEnvType(envWithDefaults);

if (webEnv instanceof ArkErrors) {
    throw new Error(webEnv.summary);
}

export const WEB_ENV = {
    ...webEnv,
};
